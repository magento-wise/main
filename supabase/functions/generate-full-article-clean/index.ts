import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { article_id } = await req.json();
    
    if (!article_id) {
      throw new Error('Missing article_id parameter');
    }
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get article data
    const { data: article, error: articleError } = await supabase
      .from('articles')
      .select('*')
      .eq('id', article_id)
      .single();

    if (articleError || !article) {
      throw new Error('Article not found');
    }

    // Get user settings (ONLY user_id, NO customer_id)
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('user_id', article.user_id)
      .single();

    if (customerError) {
      console.warn('Customer data not found, using defaults');
    }

    // Get Claude AI Enhancement Prompt from /prompt-center
    const { data: enhancementPrompt, error: promptError } = await supabase
      .from('platform_default_prompts')
      .select('prompt_content')
      .eq('prompt_type', 'claude_enhancement')
      .eq('is_active', true)
      .single();

    if (promptError || !enhancementPrompt) {
      throw new Error('Claude AI Enhancement Prompt not found in /prompt-center');
    }

    // Get ALL custom instructions from /strategy
    const { data: customInstructions, error: instructionsError } = await supabase
      .from('user_prompt_overrides')
      .select('custom_prompt_content')
      .eq('user_id', article.user_id)  // ONLY user_id
      .eq('prompt_type', 'content_generation')
      .eq('is_active', true);

    if (instructionsError) {
      console.warn('Custom instructions not found, continuing without them');
    }

    // Extract strategy settings
    const strategySettings = customer?.strategy_settings || {};
    const allCustomInstructions = [
      ...(customInstructions?.map(ci => ci.custom_prompt_content).filter(Boolean) || []),
      strategySettings.customPrompt || ''
    ].filter(Boolean).join('\n\n');

    // Build comprehensive prompt
    const fullPrompt = `${enhancementPrompt.prompt_content}

ARTICLE CONTEXT:
Title: ${article.title}
Video Title: ${article.video_title || article.title}
Channel: ${article.channel_name}

FULL VIDEO TRANSCRIPT:
${article.transcript || 'No transcript available'}

USER'S COMPLETE STRATEGY SETTINGS:
${strategySettings.contentGoals ? `📝 Content Goals: ${strategySettings.contentGoals.join(', ')}` : ''}
${strategySettings.targetAudience ? `🎯 Target Audience: ${strategySettings.targetAudience}` : ''}
${strategySettings.messageStyle ? `🧠 Message Psychology: ${strategySettings.messageStyle.join(', ')}` : ''}
${strategySettings.communicationStyle ? `💬 Communication Style: ${strategySettings.communicationStyle}` : ''}
${strategySettings.contentDepth ? `📊 Content Depth: ${strategySettings.contentDepth}` : ''}
${strategySettings.contentLength ? `📏 Content Length: ${strategySettings.contentLength}` : ''}

${allCustomInstructions ? `
🎯 CUSTOM USER INSTRUCTIONS (HIGHEST PRIORITY):
${allCustomInstructions}
` : ''}

Generate a complete, high-quality article based on the transcript and strategy settings above.`;

    // Get API key - try multiple sources
    let anthropicApiKey = customer?.ai_integrations?.claude_api_key || 
                         Deno.env.get('ANTHROPIC_API_KEY');

    // Try platform_api_keys table as fallback
    if (!anthropicApiKey) {
      const { data: apiKeyData } = await supabase
        .from('platform_api_keys')
        .select('api_key')
        .eq('provider', 'anthropic')
        .eq('user_id', article.user_id)
        .eq('status', 'active')
        .single();
      
      anthropicApiKey = apiKeyData?.api_key;
    }

    if (!anthropicApiKey) {
      throw new Error('No Claude API key found. Please configure your API key.');
    }

    // Call Claude AI
    const claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicApiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4000,
        temperature: 0.3,
        messages: [{
          role: 'user',
          content: fullPrompt
        }]
      })
    });

    if (!claudeResponse.ok) {
      throw new Error(`Claude API error: ${claudeResponse.status}`);
    }

    const claudeResult = await claudeResponse.json();
    const generatedContent = claudeResult.content[0]?.text;

    if (!generatedContent) {
      throw new Error('No content generated by Claude AI');
    }

    // Create excerpt from first 200 characters
    const excerpt = generatedContent.substring(0, 200).trim() + '...';

    // Update article with generated content
    const { error: updateError } = await supabase
      .from('articles')
      .update({
        content: generatedContent,
        excerpt: excerpt,
        workflow_stage: 'awaiting_final_approval',
        status: 'ready_for_review',
        ai_generated_at: new Date().toISOString(),
        enhanced_by: 'Claude AI',
        enhanced_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', article_id);

    if (updateError) {
      throw new Error('Failed to update article with generated content');
    }

    return new Response(JSON.stringify({
      success: true,
      article_id: article_id,
      message: 'Article generated successfully',
      content_length: generatedContent.length
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error in generate-full-article-clean:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message || 'An unexpected error occurred'
    }), { 
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});