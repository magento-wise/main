import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { userId, customerId } = await req.json()
    
    if (!userId) {
      throw new Error('userId is required')
    }

    console.log('🔍 Validating custom prompts for user:', userId)

    const validationResults = {
      valid: true,
      missing_prompts: [],
      warnings: [],
      prompt_status: {}
    }

    // 1. Check Claude Enhancement Prompt (required for article generation)
    const { data: claudePrompt, error: claudeError } = await supabaseClient
      .from('platform_default_prompts')
      .select('prompt_content, prompt_name, updated_at')
      .eq('prompt_type', 'claude_enhancement')
      .eq('is_active', true)
      .maybeSingle()

    if (!claudePrompt) {
      validationResults.valid = false
      validationResults.missing_prompts.push({
        type: 'claude_enhancement',
        location: '/prompt-center',
        description: 'Claude Enhancement Prompt for article generation',
        required: true
      })
    }
    
    validationResults.prompt_status.claude_enhancement = {
      exists: !!claudePrompt,
      last_updated: claudePrompt?.updated_at,
      name: claudePrompt?.prompt_name
    }

    // 2. Check Banner Prompt Template (required for banner generation)
    if (customerId) {
      const { data: bannerPrompt, error: bannerError } = await supabaseClient
        .from('banner_generation_prompts')
        .select('base_prompt_template, prompt_name, updated_at')
        .eq('user_id', userId)
        .eq('customer_id', customerId)
        .eq('is_active', true)
        .maybeSingle()

      if (!bannerPrompt) {
        validationResults.valid = false
        validationResults.missing_prompts.push({
          type: 'banner_prompt_template',
          location: '/banner-prompt',
          description: 'Banner generation prompt template',
          required: true
        })
      }

      validationResults.prompt_status.banner_prompt_template = {
        exists: !!bannerPrompt,
        last_updated: bannerPrompt?.updated_at,
        name: bannerPrompt?.prompt_name
      }
    }

    // 3. Check other common prompt types that might be needed
    const optionalPromptTypes = [
      'content_generation',
      'article_review',
      'wordpress_publishing'
    ]

    for (const promptType of optionalPromptTypes) {
      const { data: prompt } = await supabaseClient
        .from('platform_default_prompts')
        .select('prompt_content, prompt_name, updated_at')
        .eq('prompt_type', promptType)
        .eq('is_active', true)
        .maybeSingle()

      validationResults.prompt_status[promptType] = {
        exists: !!prompt,
        last_updated: prompt?.updated_at,
        name: prompt?.prompt_name,
        optional: true
      }

      if (!prompt) {
        validationResults.warnings.push({
          type: promptType,
          message: `Optional prompt '${promptType}' not configured`,
          location: '/prompt-center'
        })
      }
    }

    // Summary message
    let summary = ''
    if (validationResults.valid) {
      summary = '✅ All required custom prompts are configured. System will use only your prompts.'
    } else {
      summary = `❌ Missing ${validationResults.missing_prompts.length} required custom prompt(s). Configure them to prevent system fallbacks.`
    }

    console.log('🎯 Validation complete:', summary)

    return new Response(
      JSON.stringify({
        ...validationResults,
        summary,
        user_id: userId,
        customer_id: customerId,
        timestamp: new Date().toISOString()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Prompt validation error:', error)
    
    return new Response(
      JSON.stringify({ 
        valid: false,
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
        status: 500 
      }
    )
  }
})