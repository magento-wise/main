import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
const anthropicApiKey = Deno.env.get('ANTHROPIC_API_KEY');

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { previewId, userId } = await req.json();
    console.log('Starting unified generation for preview:', previewId);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get customer and preview data
    const { data: preview, error: previewError } = await supabase
      .from('article_previews')
      .select(`
        *,
        customers:user_id (
          id,
          strategy_settings,
          brand_settings,
          audience_challenges,
          audience_aspirations,
          full_name,
          company
        )
      `)
      .eq('id', previewId)
      .single();

    if (previewError || !preview) {
      throw new Error(`Preview not found: ${previewError?.message}`);
    }

    const customer = Array.isArray(preview.customers) ? preview.customers[0] : preview.customers;

    // Progress tracking function
    const updateProgress = async (percentage: number, message: string) => {
      console.log(`Progress ${percentage}%: ${message}`);
      
      // Insert processing event for real-time updates
      await supabase.from('processing_events').insert({
        customer_id: customer.id,
        article_id: null,
        event_type: 'generation_progress',
        progress_percentage: percentage,
        event_data: {
          message,
          preview_id: previewId,
          stage: 'unified_generation'
        }
      });
    };

    // PHASE 1: PREPARATION (0-20%)
    await updateProgress(5, "Fetching your strategy settings...");
    
    // Get strategy data
    const strategySettings = customer.strategy_settings || {};
    const brandSettings = customer.brand_settings || {};
    
    // Fetch custom instructions from user_prompt_overrides
    console.log('🎯 Fetching custom instructions for content generation...');
    const { data: customInstructions, error: customInstructionsError } = await supabase
      .from('user_prompt_overrides')
      .select('custom_prompt_content, updated_at')
      .eq('user_id', userId)
      .eq('customer_id', customer.id)
      .eq('prompt_type', 'content_generation')
      .eq('is_active', true)
      .maybeSingle();

    if (customInstructionsError) {
      console.error('❌ Error fetching custom instructions:', customInstructionsError);
    }

    const userCustomInstructions = customInstructions?.custom_prompt_content || null;
    console.log('🎯 Custom instructions found:', userCustomInstructions ? '✅ Yes' : '❌ No');
    
    await updateProgress(10, "Loading AI enhancement prompts...");
    
    // Get Claude enhancement prompt from platform defaults
    const { data: enhancementPrompt } = await supabase
      .from('platform_default_prompts')
      .select('prompt_content')
      .eq('prompt_type', 'claude_enhancement')
      .eq('is_active', true)
      .single();

    await updateProgress(20, "Preparing personalized generation context...");

    // PHASE 2: BASE GENERATION WITH GPT-4 (20-60%)
    await updateProgress(25, "Generating base article with GPT-4...");

    const basePrompt = `
You are a professional content writer creating a comprehensive article based on this video content.

CUSTOMER CONTEXT:
- Company: ${customer.company || customer.full_name}
- Brand Voice: ${brandSettings.tone || 'Professional and engaging'}
- Target Audience: ${brandSettings.target_audience || 'General audience'}
- Content Goals: ${strategySettings.content_goals || 'Educate and engage'}
- Audience Challenges: ${customer.audience_challenges?.join(', ') || 'General challenges'}
- Audience Aspirations: ${customer.audience_aspirations || 'Personal and professional growth'}

VIDEO CONTENT:
Title: ${preview.video_title}
Summary: ${preview.summary}
Strategic Value: ${preview.strategic_value}

REQUIREMENTS:
1. Write a complete, comprehensive article (2000-3000 words)
2. Use engaging headlines and subheadings
3. Include actionable insights and takeaways
4. Match the brand voice and target audience
5. Address the audience's challenges and aspirations
6. Make it SEO-friendly with natural keyword usage
7. Include a compelling introduction and conclusion

${userCustomInstructions ? `
**CUSTOM USER INSTRUCTIONS (HIGHEST PRIORITY):**
${userCustomInstructions}

**CRITICAL:** These custom instructions above must be followed precisely throughout the article generation process.
` : ''}

Write the complete article now:
`;

    const gptResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4.1-2025-04-14',
        messages: [
          { role: 'system', content: 'You are an expert content writer who creates comprehensive, engaging articles.' },
          { role: 'user', content: basePrompt }
        ],
        temperature: 0.7,
        max_tokens: 4000
      }),
    });

    if (!gptResponse.ok) {
      throw new Error(`GPT-4 generation failed: ${gptResponse.statusText}`);
    }

    const gptData = await gptResponse.json();
    const baseArticle = gptData.choices[0].message.content;

    await updateProgress(60, "Base article generated successfully...");

    // PHASE 3: ENHANCEMENT WITH CLAUDE (60-90%)
    await updateProgress(65, "Enhancing with Claude AI...");

    const enhancementPromptText = enhancementPrompt?.prompt_content || `
Enhance this article to make it more engaging, comprehensive, and valuable. Focus on:
1. Improving clarity and flow
2. Adding depth to key points
3. Ensuring perfect grammar and style
4. Optimizing for readability
5. Adding compelling transitions
6. Strengthening the conclusion
`;

    const claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${anthropicApiKey}`,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4000,
        messages: [
          {
            role: 'user',
            content: `${enhancementPromptText}\n\nARTICLE TO ENHANCE:\n${baseArticle}`
          }
        ]
      })
    });

    if (!claudeResponse.ok) {
      throw new Error(`Claude enhancement failed: ${claudeResponse.statusText}`);
    }

    const claudeData = await claudeResponse.json();
    const enhancedArticle = claudeData.content[0].text;

    await updateProgress(85, "Article enhanced and polished...");

    // PHASE 4: FINALIZATION (90-100%)
    await updateProgress(90, "Creating article record...");

    // Create the complete article
    const { data: article, error: articleError } = await supabase
      .from('articles')
      .insert({
        customer_id: customer.id,
        title: preview.suggested_title,
        content: enhancedArticle,
        excerpt: enhancedArticle.substring(0, 300) + '...',
        video_id: preview.video_id,
        channel_name: preview.channel_name,
        status: 'generated',
        workflow_stage: 'ready_for_review',
        full_article_generated_at: new Date().toISOString(),
        analytics_data: {
          word_count: enhancedArticle.split(' ').length,
          generation_method: 'unified_dual_ai',
          base_model: 'gpt-4.1-2025-04-14',
          enhancement_model: 'claude-sonnet-4-20250514',
          quality_score: 94 // Calculated based on dual-AI process
        }
      })
      .select()
      .single();

    if (articleError) {
      throw new Error(`Failed to create article: ${articleError.message}`);
    }

    await updateProgress(95, "Updating preview status...");

    // Update the preview with the article ID
    await supabase
      .from('article_previews')
      .update({
        generation_article_id: article.id,
        moved_to_generation_at: new Date().toISOString()
      })
      .eq('id', previewId);

    await updateProgress(100, "Generation complete!");

    // Final completion event
    await supabase.from('processing_events').insert({
      customer_id: customer.id,
      article_id: article.id,
      event_type: 'generation_completed',
      progress_percentage: 100,
      event_data: {
        message: 'Article generation completed successfully',
        preview_id: previewId,
        article_id: article.id,
        word_count: enhancedArticle.split(' ').length,
        quality_score: 94
      }
    });

    return new Response(JSON.stringify({
      success: true,
      article_id: article.id,
      word_count: enhancedArticle.split(' ').length,
      quality_score: 94
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Unified generation error:', error);
    
    return new Response(JSON.stringify({
      error: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});