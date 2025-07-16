import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { articleId, userId, customerId } = await req.json()
    
    if (!articleId || !userId || !customerId) {
      throw new Error('Missing required parameters: articleId, userId, customerId')
    }

    console.log('Auto-generating banner for article:', articleId)

    // Fetch article details
    const { data: article, error: articleError } = await supabaseClient
      .from('articles')
      .select('id, title, content, excerpt')
      .eq('id', articleId)
      .single()

    if (articleError || !article) {
      throw new Error(`Failed to fetch article: ${articleError?.message}`)
    }

    // Fetch user's banner settings (from /banner-settings)
    const { data: bannerSettings } = await supabaseClient
      .from('user_banner_settings')
      .select('*')
      .eq('user_id', userId)
      .eq('customer_id', customerId)
      .maybeSingle()

    // Fetch user's custom banner prompts (from /banner-prompt)
    const { data: bannerPromptData } = await supabaseClient
      .from('banner_generation_prompts')
      .select('base_prompt_template, custom_instructions, technical_specifications')
      .eq('user_id', userId)
      .eq('customer_id', customerId)
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .maybeSingle()

    // Fetch user's API key (prefer user's own key)
    let openaiApiKey = Deno.env.get('OPENAI_API_KEY') // Fallback to system key
    
    const { data: userApiKey } = await supabaseClient
      .from('user_api_keys')
      .select('api_key')
      .eq('user_id', userId)
      .eq('api_provider', 'openai')
      .eq('is_active', true)
      .maybeSingle()

    if (userApiKey?.api_key) {
      openaiApiKey = userApiKey.api_key
      console.log('Using user-specific OpenAI API key')
    }

    if (!openaiApiKey) {
      throw new Error('No OpenAI API key available')
    }

    // Generate contextual banner prompt using both settings and custom prompts
    let bannerPrompt = generateBannerPrompt(article, bannerSettings, bannerPromptData)
    
    // DALL-E has a 4000 character limit for prompts
    if (bannerPrompt.length > 4000) {
      console.log(`Prompt too long (${bannerPrompt.length} chars), trimming to 4000...`)
      bannerPrompt = bannerPrompt.substring(0, 3997) + '...'
    }
    
    console.log('Generated banner prompt:', bannerPrompt)

    // Create banner record to track generation
    const { data: bannerRecord, error: bannerError } = await supabaseClient
      .from('article_banners')
      .insert({
        article_id: articleId,
        user_id: userId,
        customer_id: customerId,
        banner_prompt: bannerPrompt,
        generation_status: 'generating',
        generation_started_at: new Date().toISOString(),
        ai_service_used: 'openai-dalle'
      })
      .select()
      .single()

    if (bannerError) {
      throw new Error(`Failed to create banner record: ${bannerError.message}`)
    }

    // Generate banner with DALL-E
    console.log('Calling DALL-E API for banner generation...')
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: bannerPrompt,
        size: '1792x1024',
        quality: 'hd',
        style: 'natural',
        n: 1
      }),
    })

    if (!response.ok) {
      const errorData = await response.text()
      console.error('DALL-E API error response:', errorData)
      throw new Error(`DALL-E API error: ${response.status} - ${errorData}`)
    }

    const imageData = await response.json()
    console.log('OpenAI API response:', JSON.stringify(imageData, null, 2))
    
    // DALL-E 3 returns URLs directly
    const bannerData = imageData.data[0]
    let bannerUrl = bannerData.url
    
    // If it's base64 data, handle it
    if (bannerData.b64_json) {
      bannerUrl = `data:image/png;base64,${bannerData.b64_json}`
    }

    console.log('Banner generated successfully:', bannerUrl)

    // Update banner record with generated URL
    await supabaseClient
      .from('article_banners')
      .update({
        banner_url: bannerUrl,
        generation_status: 'completed',
        generation_completed_at: new Date().toISOString(),
        banner_width: 1792,
        banner_height: 1024,
        file_format: 'png'
      })
      .eq('id', bannerRecord.id)

    // Update article with banner URL and move to banner approval stage
    await supabaseClient
      .from('articles')
      .update({
        featured_image_url: bannerUrl,
        workflow_stage: 'awaiting_banner_approval'
      })
      .eq('id', articleId)

    // Create success notification
    await supabaseClient
      .from('notifications')
      .insert({
        user_id: userId,
        customer_id: customerId,
        type: 'banner_ready',
        title: 'Banner Generated Successfully',
        message: `Banner has been generated for "${article.title}". Please review and approve.`,
        data: {
          article_id: articleId,
          article_title: article.title,
          banner_url: bannerUrl,
          stage: 'awaiting_banner_approval'
        }
      })

    return new Response(
      JSON.stringify({ 
        success: true, 
        bannerUrl,
        message: 'Banner generated successfully' 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Banner generation error:', error)
    
    // Try to update banner record with error if we have the data
    try {
      const { articleId } = await req.json()
      if (articleId) {
        const supabaseClient = createClient(
          Deno.env.get('SUPABASE_URL') ?? '',
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )
        
        await supabaseClient
          .from('article_banners')
          .update({
            generation_status: 'failed',
            error_message: error.message,
            generation_completed_at: new Date().toISOString()
          })
          .eq('article_id', articleId)
      }
    } catch (updateError) {
      console.error('Failed to update banner record with error:', updateError)
    }

    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
        status: 500 
      }
    )
  }
})

function generateBannerPrompt(article: any, bannerSettings: any, bannerPromptData: any): string {
  // Start with the user's custom base prompt template if available (from /banner-prompt page)
  let basePrompt = bannerPromptData?.base_prompt_template || 
    `Create a professional banner image specifically for an article titled "${article.title}". The image should visually represent the article's topic and themes.`
  
  // Replace article variables in the template
  if (basePrompt.includes('{article_title}')) {
    basePrompt = basePrompt.replace(/\{article_title\}/g, article.title || 'Untitled Article');
  }
  
  if (basePrompt.includes('{article_content}')) {
    const content = article.content ? article.content.substring(0, 300) : article.excerpt || '';
    basePrompt = basePrompt.replace(/\{article_content\}/g, content);
  }
  
  if (basePrompt.includes('{article_excerpt}')) {
    basePrompt = basePrompt.replace(/\{article_excerpt\}/g, article.excerpt || '');
  }
  
  // Replace banner settings variables
  if (bannerSettings) {
    if (basePrompt.includes('{design_style}')) {
      basePrompt = basePrompt.replace(/\{design_style\}/g, bannerSettings.design_style || 'professional');
    }
    
    if (basePrompt.includes('{visual_mood}')) {
      basePrompt = basePrompt.replace(/\{visual_mood\}/g, bannerSettings.visual_mood || 'modern');
    }
    
    if (basePrompt.includes('{banner_style}')) {
      basePrompt = basePrompt.replace(/\{banner_style\}/g, bannerSettings.banner_style || 'clean');
    }
    
    if (basePrompt.includes('{brand_colors}')) {
      const colors = [];
      if (bannerSettings.primary_brand_color) colors.push(bannerSettings.primary_brand_color);
      if (bannerSettings.secondary_brand_color) colors.push(bannerSettings.secondary_brand_color);
      if (bannerSettings.accent_color) colors.push(bannerSettings.accent_color);
      basePrompt = basePrompt.replace(/\{brand_colors\}/g, colors.join(', ') || 'modern colors');
    }
    
    if (basePrompt.includes('{color_intensity}')) {
      basePrompt = basePrompt.replace(/\{color_intensity\}/g, bannerSettings.color_intensity || 'medium');
    }
    
    if (basePrompt.includes('{complexity_level}')) {
      basePrompt = basePrompt.replace(/\{complexity_level\}/g, bannerSettings.complexity_level || 'balanced');
    }
    
    if (basePrompt.includes('{preferred_elements}')) {
      const elements = bannerSettings.preferred_elements ? bannerSettings.preferred_elements.join(', ') : '';
      basePrompt = basePrompt.replace(/\{preferred_elements\}/g, elements);
    }
    
    if (basePrompt.includes('{avoid_elements}')) {
      const avoidElements = bannerSettings.avoid_elements ? bannerSettings.avoid_elements.join(', ') : '';
      basePrompt = basePrompt.replace(/\{avoid_elements\}/g, avoidElements);
    }
    
    if (basePrompt.includes('{business_industry}')) {
      basePrompt = basePrompt.replace(/\{business_industry\}/g, bannerSettings.business_industry || '');
    }
    
    if (basePrompt.includes('{inspiration_keywords}')) {
      const keywords = bannerSettings.inspiration_keywords ? bannerSettings.inspiration_keywords.join(', ') : '';
      basePrompt = basePrompt.replace(/\{inspiration_keywords\}/g, keywords);
    }
  }
  
  // Replace custom prompt variable
  if (basePrompt.includes('{custom_prompt}')) {
    basePrompt = basePrompt.replace(/\{custom_prompt\}/g, bannerPromptData?.custom_instructions || '');
  }
  
  // Replace technical specs variable
  if (basePrompt.includes('{technical_specs}')) {
    const techSpecs = bannerPromptData?.technical_specifications || 
      'Create a horizontal banner image, high resolution, professional quality, no text overlays.';
    basePrompt = basePrompt.replace(/\{technical_specs\}/g, techSpecs);
  }
  
  // If the template doesn't use variables, append the settings as before (fallback)
  if (!bannerPromptData?.base_prompt_template || 
      (!basePrompt.includes('{') && !basePrompt.includes('}'))) {
    
    // Add brand colors
    if (bannerSettings?.primary_brand_color) {
      basePrompt += ` Use ${bannerSettings.primary_brand_color} as the primary color.`;
    }
    if (bannerSettings?.secondary_brand_color) {
      basePrompt += ` Include ${bannerSettings.secondary_brand_color} as an accent color.`;
    }

    // Add style preferences
    if (bannerSettings?.design_style) {
      basePrompt += ` Style: ${bannerSettings.design_style}.`;
    }
    if (bannerSettings?.visual_mood) {
      basePrompt += ` Mood: ${bannerSettings.visual_mood}.`;
    }

    // Add business context
    if (bannerSettings?.business_industry) {
      basePrompt += ` Industry context: ${bannerSettings.business_industry}.`;
    }

    // Add visual elements
    if (bannerSettings?.preferred_elements && bannerSettings.preferred_elements.length > 0) {
      basePrompt += ` Include elements: ${bannerSettings.preferred_elements.join(', ')}.`;
    }
    if (bannerSettings?.avoid_elements && bannerSettings.avoid_elements.length > 0) {
      basePrompt += ` Avoid: ${bannerSettings.avoid_elements.join(', ')}.`;
    }

    // Add custom instructions
    if (bannerPromptData?.custom_instructions) {
      basePrompt += ` ${bannerPromptData.custom_instructions}`;
    }

    // Add technical specifications
    const techSpecs = bannerPromptData?.technical_specifications || 
      ' Create a horizontal banner image, high resolution, professional quality, no text overlays.';
    basePrompt += techSpecs;
  }

  return basePrompt;
}