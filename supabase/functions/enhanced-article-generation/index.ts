import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface EnhancedArticleGenerationRequest {
  article_id: string;
  preview_id: string;
  user_id: string;
  customer_id: string;
  claude_prompt: string;
  customer_data: any;
  preview_data: any;
  triggered_by: string;
  priority: string;
}

interface EnhancedArticleGenerationResponse {
  success: boolean;
  message: string;
  article_id?: string;
  enhanced_content?: string;
  error?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Parse request body
    const {
      article_id,
      preview_id,
      user_id,
      customer_id,
      claude_prompt,
      customer_data,
      preview_data,
      triggered_by,
      priority
    }: EnhancedArticleGenerationRequest = await req.json()

    console.log('🎯 Enhanced Article Generation Request:', {
      article_id,
      preview_id,
      user_id,
      customer_id,
      triggered_by,
      priority
    });

    // Validate required parameters
    if (!article_id || !preview_id || !user_id || !customer_id) {
      throw new Error('Missing required parameters: article_id, preview_id, user_id, customer_id')
    }

    // Get the article data
    const { data: article, error: articleError } = await supabase
      .from('articles')
      .select('*')
      .eq('id', article_id)
      .single()

    if (articleError || !article) {
      throw new Error(`Article not found: ${articleError?.message || 'Unknown error'}`)
    }

    console.log('✅ Article data loaded:', {
      articleId: article.id,
      title: article.title,
      workflowStage: article.workflow_stage
    });

    // Prepare the enhancement context
    const enhancementContext = {
      article: {
        title: article.title,
        content: article.content || '',
        language: article.language || 'English'
      },
      customer: customer_data,
      preview: preview_data
    };

    console.log('🔧 Enhancement context prepared:', {
      articleTitle: enhancementContext.article.title,
      customerCompany: enhancementContext.customer?.company,
      previewTitle: enhancementContext.preview?.suggested_title
    });

    // Call Claude AI for enhancement
    const enhancedContent = await callClaudeAI(claude_prompt, enhancementContext);

    if (!enhancedContent) {
      throw new Error('Failed to generate enhanced content from Claude AI')
    }

    console.log('✅ Enhanced content generated successfully');

    // Update the article with enhanced content
    const { error: updateError } = await supabase
      .from('articles')
      .update({
        content: enhancedContent,
        workflow_stage: 'awaiting_final_approval',
        status: 'enhancement_completed',
        enhancement_completed_at: new Date().toISOString(),
        enhanced_content: enhancedContent,
        original_content: article.content || ''
      })
      .eq('id', article_id)

    if (updateError) {
      console.error('❌ Error updating article with enhanced content:', updateError);
      throw new Error(`Failed to update article: ${updateError.message}`)
    }

    console.log('✅ Article updated with enhanced content');

    // Log the enhancement process
    const { error: logError } = await supabase
      .from('enhancement_log')
      .insert({
        article_id: article_id,
        preview_id: preview_id,
        user_id: user_id,
        customer_id: customer_id,
        triggered_by: triggered_by,
        status: 'completed',
        enhanced_content_length: enhancedContent.length,
        completed_at: new Date().toISOString()
      })

    if (logError) {
      console.error('Warning: Failed to log enhancement process:', logError);
    }

    const response: EnhancedArticleGenerationResponse = {
      success: true,
      message: 'Article enhanced successfully with Claude AI',
      article_id: article_id,
      enhanced_content: enhancedContent
    };

    console.log('🎉 Enhanced article generation completed successfully');

    return new Response(
      JSON.stringify(response),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('❌ Enhanced Article Generation Error:', error);

    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Internal server error' 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})

/**
 * Call Claude AI for content enhancement
 */
async function callClaudeAI(prompt: string, context: any): Promise<string> {
  try {
    console.log('🤖 Calling Claude AI for enhancement...');

    // Get Claude API key from environment
    const claudeApiKey = Deno.env.get('CLAUDE_API_KEY');
    if (!claudeApiKey) {
      throw new Error('Claude API key not configured');
    }

    // Prepare the prompt with context
    const enhancedPrompt = preparePromptWithContext(prompt, context);

    console.log('📝 Enhanced prompt prepared, calling Claude API...');

    // Call Claude API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': claudeApiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4000,
        messages: [
          {
            role: 'user',
            content: enhancedPrompt
          }
        ]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Claude API error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorText
      });
      throw new Error(`Claude API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    
    if (!data.content || !data.content[0] || !data.content[0].text) {
      throw new Error('Invalid response from Claude API');
    }

    const enhancedContent = data.content[0].text;
    console.log('✅ Claude AI enhancement completed');

    return enhancedContent;

  } catch (error) {
    console.error('❌ Error calling Claude AI:', error);
    throw error;
  }
}

/**
 * Prepare the prompt with context variables
 */
function preparePromptWithContext(prompt: string, context: any): string {
  let enhancedPrompt = prompt;

  // Replace context variables
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.company\}\}/g, context.customer?.company || 'the company');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.website_analysis_data\.industry\}\}/g, context.customer?.website_analysis_data?.industry || 'Business');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.strategy_settings\.industry\}\}/g, context.customer?.strategy_settings?.industry || 'Business');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.website_analysis_data\.brand_personality\}\}/g, context.customer?.website_analysis_data?.brand_personality || 'Professional and approachable');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.brand_settings\.brand_personality\}\}/g, context.customer?.brand_settings?.brand_personality || 'Professional and approachable');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.brand_settings\.brand_voice\}\}/g, context.customer?.brand_settings?.brand_voice || 'Expert but accessible');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.website_analysis_data\.tone_of_voice\}\}/g, context.customer?.website_analysis_data?.tone_of_voice || 'Expert but accessible');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.strategy_settings\.targetAudience\}\}/g, context.customer?.strategy_settings?.targetAudience || 'business professionals');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.strategy_settings\.audienceProfile\}\}/g, context.customer?.strategy_settings?.audienceProfile || 'business professionals');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.strategy_settings\.contentGoal\}\}/g, context.customer?.strategy_settings?.contentGoal || 'inform and engage audience');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.strategy_settings\.communicationStyle\}\}/g, context.customer?.strategy_settings?.communicationStyle || 'conversational and professional');
  enhancedPrompt = enhancedPrompt.replace(/\{\{customer\.strategy_settings\.qualityLevel\}\}/g, context.customer?.strategy_settings?.qualityLevel || 'standard');
  enhancedPrompt = enhancedPrompt.replace(/\{\{language\}\}/g, context.article?.language || 'English');
  enhancedPrompt = enhancedPrompt.replace(/\{\{article\.title\}\}/g, context.article?.title || 'Article Title');
  enhancedPrompt = enhancedPrompt.replace(/\{\{article\.content\}\}/g, context.article?.content || '');

  return enhancedPrompt;
} 