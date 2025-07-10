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

    // Get the approved preview with video transcript if available
    const { data: preview, error: previewError } = await supabase
      .from('article_previews')
      .select(`
        *,
        video_transcript:content_queue!inner(transcript, video_title, video_url, video_duration)
      `)
      .eq('id', previewId)
      .single();

    if (previewError || !preview) {
      console.log('Preview fetch error or no preview found:', previewError);
      // Fallback to basic preview data without transcript
      const { data: basicPreview, error: basicError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('id', previewId)
        .single();
      
      if (basicError || !basicPreview) {
        throw new Error(`Failed to fetch preview: ${basicError?.message || previewError?.message}`);
      }
      
      preview = basicPreview;
    }

    // Get customer data with complete customization settings
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select(`
        *,
        user_banner_settings!inner(
          primary_brand_color,
          secondary_brand_color,
          design_style,
          visual_mood,
          business_industry
        )
      `)
      .eq('user_id', userId)
      .single();

    if (customerError) {
      console.log('Customer fetch error, trying basic query:', customerError);
      // Fallback to basic customer data
      const { data: basicCustomer, error: basicError } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (basicError || !basicCustomer) {
        throw new Error(`Failed to fetch customer: ${basicError?.message || customerError?.message}`);
      }
      
      customer = basicCustomer;
    } else if (!customer) {
      throw new Error('Customer not found');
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

    // Build comprehensive generation prompt with all user customizations
    const brandSettings = customer.brand_settings || {};
    const strategySettings = customer.strategy_settings || {};
    const bannerSettings = customer.user_banner_settings?.[0] || {};
    const keywords = seoKeywords?.map(k => k.keyword_text).join(', ') || '';
    const videoTranscript = preview.video_transcript?.[0]?.transcript || '';
    
    const basePrompt = customPrompts?.[0]?.custom_prompt_content || 
      defaultPrompts?.[0]?.prompt_content || 
      `Create a comprehensive, engaging article based on the provided video content.`;

    const enhancedPrompt = `
${basePrompt}

BRAND VOICE & STYLE:
${brandSettings.tone ? `- Tone: ${brandSettings.tone}` : ''}
${brandSettings.style ? `- Writing Style: ${brandSettings.style}` : ''}
${brandSettings.target_audience ? `- Target Audience: ${brandSettings.target_audience}` : ''}
${bannerSettings.business_industry ? `- Industry Context: ${bannerSettings.business_industry}` : ''}
${bannerSettings.visual_mood ? `- Brand Mood: ${bannerSettings.visual_mood}` : ''}

CONTENT STRATEGY:
${strategySettings.content_focus ? `- Content Focus: ${strategySettings.content_focus}` : ''}
${strategySettings.article_length ? `- Preferred Length: ${strategySettings.article_length}` : ''}
${strategySettings.language ? `- Language: ${strategySettings.language}` : ''}
${strategySettings.target_audience ? `- Target Audience Details: ${strategySettings.target_audience}` : ''}
${customer.audience_challenges ? `- Address These Challenges: ${customer.audience_challenges.join(', ')}` : ''}
${customer.audience_aspirations ? `- Audience Goals: ${customer.audience_aspirations}` : ''}

SEO & OPTIMIZATION:
${keywords ? `- Primary Keywords (incorporate naturally): ${keywords}` : ''}
- Structure with clear H2 and H3 headings
- Write an engaging meta description (155 characters max)
- Include internal linking opportunities
- Add a compelling conclusion with clear call-to-action
- Optimize for readability and engagement

SOURCE CONTENT:
Video Title: ${preview.video_title || 'N/A'}
Suggested Article Title: ${preview.suggested_title}
Channel: ${preview.channel_name}
Video Summary: ${preview.summary}
Strategic Value: ${preview.strategic_value}
Strategic Fit: ${preview.strategic_fit || 'General Content'}

${videoTranscript ? `
FULL VIDEO TRANSCRIPT:
${videoTranscript.substring(0, 4000)}${videoTranscript.length > 4000 ? '...[transcript continues]' : ''}
` : ''}

INSTRUCTIONS:
Create a comprehensive, well-researched article that:
1. Uses the video transcript as the primary source material
2. Incorporates the brand voice and industry context
3. Addresses the target audience's specific challenges and aspirations  
4. Follows SEO best practices with natural keyword integration
5. Maintains the strategic value and fit outlined in the preview
6. Is engaging, actionable, and provides real value to readers

Please structure the article with:
- Compelling headline
- Engaging introduction (hook + preview of value)
- Well-organized body sections with clear headings
- Practical examples and actionable insights
- Strong conclusion with clear next steps
- Suggested meta description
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
            content: `You are an expert content writer and strategist who creates highly engaging, SEO-optimized articles. 

WRITING EXPERTISE:
- Create compelling narratives that capture and hold reader attention
- Use advanced SEO techniques while maintaining natural, readable content
- Adapt writing style to match specific brand voices and target audiences
- Structure content for optimal readability and user engagement
- Incorporate data-driven insights and actionable advice

ARTICLE STRUCTURE REQUIREMENTS:
- Start with a hook that immediately captures attention
- Use clear, descriptive headings (H1, H2, H3) that aid both readers and SEO
- Include practical examples, case studies, or real-world applications
- Provide actionable takeaways and next steps
- End with a compelling call-to-action that drives engagement

Always prioritize value delivery while maintaining brand consistency and strategic alignment.`
          },
          {
            role: 'user',
            content: enhancedPrompt
          }
        ],
        max_tokens: 4000,
        temperature: 0.7
      }),
    });

    if (!openaiResponse.ok) {
      const errorData = await openaiResponse.text();
      throw new Error(`OpenAI API error: ${openaiResponse.status} - ${errorData}`);
    }

    const openaiData = await openaiResponse.json();
    const generatedContent = openaiData.choices[0].message.content;

    // Update progress - Content Enhancement
    await supabase
      .from('processing_events')
      .insert({
        customer_id: customer.id,
        article_id: article.id,
        event_type: 'article_generation_progress',
        progress_percentage: 75,
        event_data: { 
          status: 'Finalizing article structure and SEO optimization...',
          word_count: generatedContent.split(' ').length
        }
      });

    // Extract excerpt and meta description from generated content
    const lines = generatedContent.split('\n').filter(line => line.trim());
    const firstParagraphLine = lines.find(line => 
      line.length > 50 && 
      !line.startsWith('#') && 
      !line.toLowerCase().includes('meta description') &&
      !line.toLowerCase().includes('introduction')
    ) || generatedContent.substring(0, 200);
    
    const excerpt = firstParagraphLine.length > 200 ? 
      firstParagraphLine.substring(0, 197) + '...' : 
      firstParagraphLine;

    // Extract meta description if provided in the generated content
    const metaDescMatch = generatedContent.match(/(?:meta description|description):\s*(.+)/i);
    const metaDescription = metaDescMatch ? metaDescMatch[1].substring(0, 155) : excerpt.substring(0, 155);

    // Update the article with generated content and metadata
    const { error: updateError } = await supabase
      .from('articles')
      .update({
        content: generatedContent,
        excerpt: excerpt,
        status: 'awaiting_final_approval',
        workflow_stage: 'awaiting_final_approval',
        full_article_generated_at: new Date().toISOString(),
        analytics_data: {
          word_count: generatedContent.split(' ').length,
          meta_description: metaDescription,
          generation_model: 'gpt-4.1-2025-04-14',
          generation_timestamp: new Date().toISOString(),
          used_transcript: !!videoTranscript,
          used_custom_prompts: !!customPrompts?.[0],
          seo_keywords_count: keywords ? keywords.split(',').length : 0
        }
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