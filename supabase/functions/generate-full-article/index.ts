import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { previewId, userId } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    
    if (!openaiApiKey) {
      console.error('OpenAI API key not configured');
      return new Response(
        JSON.stringify({ error: 'OpenAI API key not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Starting article generation for preview ${previewId}`);

    // Get the approved preview
    const { data: preview, error: previewError } = await supabase
      .from('article_previews')
      .select('*')
      .eq('id', previewId)
      .single();

    if (previewError || !preview) {
      throw new Error(`Failed to fetch preview: ${previewError?.message}`);
    }

    // Get customer data for brand settings
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (customerError || !customer) {
      throw new Error(`Failed to fetch customer: ${customerError?.message}`);
    }

    // Get SEO keywords
    const { data: seoKeywords } = await supabase
      .from('seo_keywords')
      .select('keyword_text, search_intent, is_primary')
      .eq('customer_id', customer.id)
      .eq('is_primary', true)
      .limit(5);

    // Get user's custom prompts or platform defaults
    const { data: customPrompts } = await supabase
      .from('user_prompt_overrides')
      .select('*')
      .eq('user_id', userId)
      .eq('prompt_type', 'article_generation')
      .eq('is_active', true);

    const { data: defaultPrompts } = await supabase
      .from('platform_default_prompts')
      .select('*')
      .eq('prompt_type', 'article_generation')
      .eq('is_active', true);

    // Create the article record first
    const { data: article, error: articleError } = await supabase
      .from('articles')
      .insert({
        customer_id: customer.id,
        title: preview.suggested_title,
        video_id: preview.video_id,
        channel_name: preview.channel_name,
        status: 'generating_full_article',
        workflow_stage: 'generating_full_article',
        queued_for_generation_at: new Date().toISOString()
      })
      .select()
      .single();

    if (articleError) {
      throw new Error(`Failed to create article: ${articleError.message}`);
    }

    console.log(`Created article record ${article.id}, starting generation`);

    // Update preview with article connection
    await supabase
      .from('article_previews')
      .update({ generation_article_id: article.id })
      .eq('id', previewId);

    // Create processing event for progress tracking
    await supabase
      .from('processing_events')
      .insert({
        customer_id: customer.id,
        article_id: article.id,
        event_type: 'article_generation_started',
        progress_percentage: 0,
        event_data: {
          preview_id: previewId,
          title: preview.suggested_title
        }
      });

    // Build the generation prompt
    const brandSettings = customer.brand_settings || {};
    const strategySettings = customer.strategy_settings || {};
    const keywords = seoKeywords?.map(k => k.keyword_text).join(', ') || '';
    
    const basePrompt = customPrompts?.[0]?.custom_prompt_content || 
      defaultPrompts?.[0]?.prompt_content || 
      `Create a comprehensive, engaging article based on the provided video content.`;

    const enhancedPrompt = `
${basePrompt}

BRAND VOICE & STYLE:
${brandSettings.tone ? `- Tone: ${brandSettings.tone}` : ''}
${brandSettings.style ? `- Writing Style: ${brandSettings.style}` : ''}
${brandSettings.target_audience ? `- Target Audience: ${brandSettings.target_audience}` : ''}

CONTENT STRATEGY:
${strategySettings.content_focus ? `- Content Focus: ${strategySettings.content_focus}` : ''}
${strategySettings.article_length ? `- Preferred Length: ${strategySettings.article_length}` : ''}
${customer.audience_challenges ? `- Address Challenges: ${customer.audience_challenges.join(', ')}` : ''}
${customer.audience_aspirations ? `- Audience Goals: ${customer.audience_aspirations}` : ''}

SEO REQUIREMENTS:
${keywords ? `- Primary Keywords: ${keywords}` : ''}
- Include relevant headings (H2, H3) for better structure
- Write an engaging meta description
- Include a compelling conclusion with call-to-action

SOURCE CONTENT:
Title: ${preview.suggested_title}
Video Summary: ${preview.summary}
Strategic Value: ${preview.strategic_value}
Channel: ${preview.channel_name}

Please create a well-structured, engaging article that incorporates the brand voice, addresses the target audience's needs, and follows SEO best practices.
`;

    // Update progress
    await supabase
      .from('processing_events')
      .insert({
        customer_id: customer.id,
        article_id: article.id,
        event_type: 'article_generation_progress',
        progress_percentage: 25,
        event_data: { status: 'Analyzing content and preparing generation...' }
      });

    // Generate article with OpenAI
    console.log('Calling OpenAI API for article generation');
    
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4.1-2025-04-14',
        messages: [
          {
            role: 'system',
            content: 'You are an expert content writer who creates engaging, SEO-optimized articles. Always structure your articles with clear headings, compelling introductions, detailed body sections, and strong conclusions.'
          },
          {
            role: 'user',
            content: enhancedPrompt
          }
        ],
        max_tokens: 3000,
        temperature: 0.7
      }),
    });

    if (!openaiResponse.ok) {
      const errorData = await openaiResponse.text();
      throw new Error(`OpenAI API error: ${openaiResponse.status} - ${errorData}`);
    }

    const openaiData = await openaiResponse.json();
    const generatedContent = openaiData.choices[0].message.content;

    // Update progress
    await supabase
      .from('processing_events')
      .insert({
        customer_id: customer.id,
        article_id: article.id,
        event_type: 'article_generation_progress',
        progress_percentage: 75,
        event_data: { status: 'Finalizing article structure and SEO optimization...' }
      });

    // Extract excerpt from the first paragraph
    const firstParagraph = generatedContent.split('\n\n')[1] || generatedContent.substring(0, 200);
    const excerpt = firstParagraph.length > 200 ? firstParagraph.substring(0, 197) + '...' : firstParagraph;

    // Update the article with generated content
    const { error: updateError } = await supabase
      .from('articles')
      .update({
        content: generatedContent,
        excerpt: excerpt,
        status: 'awaiting_final_approval',
        workflow_stage: 'awaiting_final_approval',
        full_article_generated_at: new Date().toISOString()
      })
      .eq('id', article.id);

    if (updateError) {
      throw new Error(`Failed to update article: ${updateError.message}`);
    }

    // Final progress update
    await supabase
      .from('processing_events')
      .insert({
        customer_id: customer.id,
        article_id: article.id,
        event_type: 'article_generation_completed',
        progress_percentage: 100,
        event_data: { 
          status: 'Article generation completed successfully',
          word_count: generatedContent.split(' ').length,
          article_id: article.id
        }
      });

    console.log(`Article generation completed for ${article.id}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        articleId: article.id,
        wordCount: generatedContent.split(' ').length,
        message: 'Article generated successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-full-article:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});