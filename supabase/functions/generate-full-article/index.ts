import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GenerationRequest {
  preview_id: string;
  customer_id: string;
  user_id: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { preview_id, customer_id, user_id }: GenerationRequest = await req.json();

    console.log('🚀 Starting article generation for preview:', preview_id);

    // 1. Fetch preview data
    const { data: preview, error: previewError } = await supabaseClient
      .from('article_previews')
      .select('*')
      .eq('id', preview_id)
      .single();

    if (previewError || !preview) {
      throw new Error(`Preview not found: ${previewError?.message}`);
    }

    // 2. Fetch customer strategy and brand settings
    const { data: customer, error: customerError } = await supabaseClient
      .from('customers')
      .select('*')
      .eq('id', customer_id)
      .single();

    if (customerError || !customer) {
      throw new Error(`Customer not found: ${customerError?.message}`);
    }

    // 3. Update article status to generating
    const { error: updateError } = await supabaseClient
      .from('articles')
      .update({ 
        status: 'generating',
        workflow_stage: 'generating_full_article'
      })
      .eq('id', preview.generation_article_id);

    if (updateError) {
      console.error('Error updating article status:', updateError);
    }

    // 4. Generate article with GPT-4
    const generatedContent = await generateArticleContent(preview, customer);

    // 5. Update article with generated content
    const { error: contentUpdateError } = await supabaseClient
      .from('articles')
      .update({
        content: generatedContent.content,
        title: generatedContent.title,
        excerpt: generatedContent.excerpt,
        status: 'ready_for_review',
        workflow_stage: 'awaiting_final_approval',
        full_article_generated_at: new Date().toISOString(),
        analytics_data: {
          word_count: generatedContent.wordCount,
          quality_score: generatedContent.qualityScore,
          reading_time_minutes: Math.ceil(generatedContent.wordCount / 200),
          ai_enhancement: true,
          generation_completed_at: new Date().toISOString()
        }
      })
      .eq('id', preview.generation_article_id);

    if (contentUpdateError) {
      throw new Error(`Failed to save generated content: ${contentUpdateError.message}`);
    }

    console.log('✅ Article generation completed successfully');

    return new Response(
      JSON.stringify({ 
        success: true, 
        article_id: preview.generation_article_id,
        word_count: generatedContent.wordCount,
        quality_score: generatedContent.qualityScore
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ Article generation failed:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

async function generateArticleContent(preview: any, customer: any) {
  const openAIKey = Deno.env.get('OPENAI_API_KEY');
  if (!openAIKey) {
    throw new Error('OpenAI API key not configured');
  }

  const brandVoice = customer.brand_settings?.brand_voice || 'Professional and engaging';
  const targetAudience = customer.audience_aspirations || 'General business audience';
  
  const prompt = `
You are an expert content writer. Generate a comprehensive, publication-ready article based on the following information:

ARTICLE DETAILS:
- Original Title: ${preview.suggested_title}
- Summary: ${preview.summary}
- Strategic Value: ${preview.strategic_value}
- Strategic Fit: ${preview.strategic_fit}
- Video Title: ${preview.video_title}
- Channel: ${preview.channel_name}

BRAND GUIDELINES:
- Brand Voice: ${brandVoice}
- Target Audience: ${targetAudience}
- Company: ${customer.company || 'Professional services'}

REQUIREMENTS:
1. Write a complete, ready-to-publish article of 1800-2500 words
2. Create an engaging, SEO-optimized title
3. Include a compelling introduction that hooks the reader
4. Structure with clear headings and subheadings
5. Add actionable insights and practical takeaways
6. Include a strong conclusion with call-to-action
7. Write in the specified brand voice
8. Optimize for the target audience
9. Make it valuable and shareable content

ARTICLE FORMAT:
- Title: [Compelling, SEO-optimized title]
- Introduction: [2-3 paragraphs that hook the reader]
- Main sections with H2/H3 headings
- Practical examples and insights
- Actionable takeaways
- Strong conclusion
- Call-to-action

Focus on creating high-quality, valuable content that readers will want to share and engage with.
`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { 
            role: 'system', 
            content: 'You are an expert content writer who creates engaging, high-quality articles that drive engagement and conversions.'
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 4000
      }),
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(`OpenAI API error: ${data.error?.message || 'Unknown error'}`);
    }

    const generatedText = data.choices[0]?.message?.content;
    if (!generatedText) {
      throw new Error('No content generated from OpenAI');
    }

    // Extract title and content
    const lines = generatedText.split('\n');
    const titleMatch = lines.find(line => line.toLowerCase().includes('title:'));
    const title = titleMatch ? titleMatch.replace(/title:\s*/i, '').trim() : preview.suggested_title;
    
    // Remove title line from content
    const content = generatedText.replace(/title:.*\n?/i, '').trim();
    
    // Calculate metrics
    const wordCount = content.split(/\s+/).length;
    const qualityScore = Math.min(95, Math.max(75, 70 + (wordCount / 50))); // Quality based on length and complexity
    
    // Generate excerpt (first 150-200 words)
    const words = content.split(/\s+/);
    const excerpt = words.slice(0, 30).join(' ') + (words.length > 30 ? '...' : '');

    return {
      title,
      content,
      excerpt,
      wordCount,
      qualityScore: Math.round(qualityScore)
    };

  } catch (error) {
    console.error('Error generating content with GPT-4:', error);
    throw new Error(`Content generation failed: ${error.message}`);
  }
}