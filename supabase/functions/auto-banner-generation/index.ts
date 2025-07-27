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

  let articleId, userId, customerId;
  
  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const requestData = await req.json()
    articleId = requestData.articleId
    userId = requestData.userId 
    customerId = requestData.customerId
    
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

    // Fetch user's custom banner prompts (from /banner-prompt) - try user-specific first, then platform default
    let { data: bannerPromptData } = await supabaseClient
      .from('banner_generation_prompts')
      .select('base_prompt_template, custom_instructions, technical_specifications')
      .eq('user_id', userId)
      .eq('customer_id', customerId)
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .maybeSingle()

    // If no user-specific prompt found, try to get any active template
    if (!bannerPromptData) {
      console.log('No user-specific banner prompt found, trying platform defaults...')
      const { data: defaultPromptData } = await supabaseClient
        .from('banner_generation_prompts')
        .select('base_prompt_template, custom_instructions, technical_specifications')
        .eq('is_active', true)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      
      bannerPromptData = defaultPromptData
    }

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
      console.error('No OpenAI API key available - checking environment and user keys')
      throw new Error('No OpenAI API key available. Please check your API key configuration.')
    }

    console.log('Using OpenAI API key:', openaiApiKey.substring(0, 10) + '...')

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

    // Generate banner with DALL-E with retry logic for rate limits
    console.log('Calling DALL-E API for banner generation...')
    let imageData;
    let attempt = 0;
    const maxAttempts = 3;
    
    while (attempt < maxAttempts) {
      try {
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

        if (response.ok) {
          imageData = await response.json()
          console.log('OpenAI API response:', JSON.stringify(imageData, null, 2))
          break; // Success, exit retry loop
        } else if (response.status === 429) {
          // Rate limit hit - implement exponential backoff
          attempt++
          const errorData = await response.text()
          console.log(`Rate limit hit (attempt ${attempt}/${maxAttempts}):`, errorData)
          
          if (attempt < maxAttempts) {
            const waitTime = Math.pow(2, attempt) * 10000; // 20s, 40s, 80s
            console.log(`Waiting ${waitTime/1000}s before retry...`)
            await new Promise(resolve => setTimeout(resolve, waitTime));
            continue;
          } else {
            // Max attempts reached, return a graceful response instead of throwing
            console.log('Rate limit exceeded after max attempts, banner will be generated later')
            
            // Update banner record to indicate it will be retried later
            await supabaseClient
              .from('article_banners')
              .update({
                generation_status: 'queued_for_retry',
                error_message: 'Rate limit exceeded, will retry shortly',
                generation_completed_at: new Date().toISOString()
              })
              .eq('id', bannerRecord.id)

            return new Response(
              JSON.stringify({ 
                success: true, 
                queued: true,
                message: 'Banner generation queued due to rate limits. It will be generated shortly.' 
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            )
          }
        } else {
          const errorData = await response.text()
          console.error('DALL-E API error response:', errorData)
          throw new Error(`DALL-E API error: ${response.status} - ${errorData}`)
        }
      } catch (error) {
        if (attempt === maxAttempts - 1) {
          throw error; // Re-throw on final attempt
        }
        attempt++;
        console.log(`API call failed (attempt ${attempt}/${maxAttempts}):`, error.message)
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5s before retry
      }
    }
    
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
        file_format: 'png',
        is_featured: true // Mark as featured banner
      })
      .eq('id', bannerRecord.id)

    // Update article with banner URL and banner_id - this should trigger the sync function
    await supabaseClient
      .from('articles')
      .update({
        featured_image_url: bannerUrl,
        banner_id: bannerRecord.id
      })
      .eq('id', articleId)

    // Double-check that the sync worked by verifying the update
    const { data: updatedArticle, error: verifyError } = await supabaseClient
      .from('articles')
      .select('featured_image_url, banner_id')
      .eq('id', articleId)
      .single()

    if (verifyError) {
      console.error('Error verifying article update:', verifyError)
    } else {
      console.log('Article updated successfully:', {
        featured_image_url: updatedArticle.featured_image_url,
        banner_id: updatedArticle.banner_id
      })
    }

    // Create success notification
    await supabaseClient
      .from('notifications')
      .insert({
        user_id: userId,
        customer_id: customerId,
        type: 'banner_ready',
        title: 'Banner Generated Successfully',
        message: `Banner has been generated for "${article.title}". The article is ready for your final review.`,
        data: {
          article_id: articleId,
          article_title: article.title,
          banner_url: bannerUrl,
          stage: 'awaiting_final_approval'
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
  // ENFORCE: Only use custom banner prompt template from your /banner-prompt page
  if (!bannerPromptData?.base_prompt_template) {
    console.error('❌ No banner prompt template found in /banner-prompt page');
    throw new Error(`
CONFIGURATION ERROR: No banner prompt template found in your /banner-prompt page.

Please configure the required banner prompt:
1. Go to /banner-prompt (admin only)
2. Create a base prompt template with variables like {article_title}, {design_style}, etc.
3. Set it as active

The system will ONLY use your custom banner prompts - no hardcoded fallbacks.
`);
  }

  let basePrompt = bannerPromptData.base_prompt_template;
  console.log('✅ Using banner prompt template from your /banner-prompt page (no fallback)');
  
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
  
  // Removed fallback logic - now strictly uses your custom template with variables

  return basePrompt;
}