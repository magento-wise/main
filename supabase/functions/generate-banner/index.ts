import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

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
    console.log('Starting banner generation...')
    
    const requestBody = await req.json()
    console.log('Request body:', requestBody)
    
    const { prompt, articleId, customerId, userId } = requestBody

    if (!prompt || !articleId || !customerId || !userId) {
      console.error('Missing required fields:', { prompt: !!prompt, articleId: !!articleId, customerId: !!customerId, userId: !!userId })
      return new Response(
        JSON.stringify({ error: 'Missing required fields: prompt, articleId, customerId, userId' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      )
    }

    // Initialize Supabase client early to access user data
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Try to get OpenAI API key from user's personal API keys first
    let openaiApiKey = '';
    
    console.log('🔑 Attempting to fetch user API key for user:', userId);
    const { data: userApiKeys, error: apiKeyError } = await supabase
      .from('user_api_keys')
      .select('api_key, api_provider')
      .eq('user_id', userId)
      .eq('api_provider', 'openai')
      .eq('is_active', true)
      .single();

    if (!apiKeyError && userApiKeys?.api_key) {
      openaiApiKey = userApiKeys.api_key;
      console.log('🔑 Using user\'s stored OpenAI API key');
    } else {
      // Fallback to system API key
      openaiApiKey = Deno.env.get('OPENAI_API_KEY') || '';
      console.log('🔑 Using system OpenAI API key as fallback');
    }

    if (!openaiApiKey) {
      console.error('❌ No OpenAI API key found');
      return new Response(
        JSON.stringify({ error: 'OpenAI API key not configured. Please add your API key in AI Tool APIs settings or contact support.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Try to get user's custom banner prompt from database
    let finalPrompt = prompt;
    
    console.log('🎨 Attempting to fetch user banner prompt for user:', userId);
    const { data: bannerPromptData, error: promptError } = await supabase
      .from('banner_generation_prompts')
      .select('base_prompt_template, custom_instructions, technical_specifications')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    if (!promptError && bannerPromptData) {
      console.log('🎨 Using user\'s stored banner prompt template');
      // Replace template variables with actual content
      let enhancedPrompt = bannerPromptData.base_prompt_template;
      
      // Add custom instructions if available
      if (bannerPromptData.custom_instructions) {
        enhancedPrompt += ` ${bannerPromptData.custom_instructions}`;
      }
      
      // Add technical specifications
      if (bannerPromptData.technical_specifications) {
        enhancedPrompt += ` ${bannerPromptData.technical_specifications}`;
      }
      
      finalPrompt = enhancedPrompt;
    } else {
      console.log('🎨 Using provided prompt (no custom template found)');
    }
    // Clean and validate prompt for DALL-E
    const cleanPrompt = finalPrompt.length > 1000 ? finalPrompt.substring(0, 1000) : finalPrompt
    console.log('Generating banner with DALL-E using cleaned prompt:', cleanPrompt.substring(0, 100) + '...')

    // Generate image using DALL-E API with better error handling
    console.log('Calling DALL-E API...')
    
    const dalleResponse = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: cleanPrompt,
        size: '1792x1024',
        quality: 'hd',
        style: 'natural',
        n: 1
      })
    })
    
    console.log('DALL-E Response Status:', dalleResponse.status)
    console.log('DALL-E Response Headers:', Object.fromEntries(dalleResponse.headers))

    if (!dalleResponse.ok) {
      const errorData = await dalleResponse.text()
      console.error('DALL-E API error response:', errorData)
      
      // Handle specific DALL-E errors
      if (dalleResponse.status === 400) {
        console.error('Bad request - likely prompt issue:', cleanPrompt)
        return new Response(
          JSON.stringify({ 
            error: 'Invalid prompt for image generation', 
            details: 'The prompt may contain restricted content or be too complex' 
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        )
      }
      
      throw new Error(`DALL-E API error: ${dalleResponse.status} - ${errorData}`)
    }

    const dalleData = await dalleResponse.json()
    console.log('DALL-E Response Data Keys:', Object.keys(dalleData))
    
    // Handle different response formats between models
    let imageUrl;
    if (dalleData.data && dalleData.data[0]) {
      // Standard DALL-E response format
      imageUrl = dalleData.data[0].url || dalleData.data[0].b64_json
    } else if (dalleData.url) {
      // Direct URL response
      imageUrl = dalleData.url
    } else {
      console.error('Unexpected response format:', dalleData)
      throw new Error('Invalid response format from image generation API')
    }

    if (!imageUrl) {
      console.error('No image URL found in response:', dalleData)
      throw new Error('No image URL returned from API')
    }

    console.log('Generated image URL:', imageUrl.substring(0, 100) + '...')

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Save banner to database
    const { error: bannerError } = await supabase
      .from('article_banners')
      .insert({
        article_id: articleId,
        customer_id: customerId,
        user_id: userId,
        banner_url: imageUrl,
        banner_prompt: prompt,
        ai_service_used: 'openai-dalle',
        generation_status: 'completed',
        generation_started_at: new Date().toISOString(),
        generation_completed_at: new Date().toISOString(),
        generation_settings: {
          model: 'dall-e-3',
          size: '1792x1024',
          quality: 'hd',
          style: 'natural'
        },
        banner_width: 1792,
        banner_height: 1024,
        file_format: 'png'
      })

    if (bannerError) {
      console.error('Error saving banner to database:', bannerError)
      return new Response(
        JSON.stringify({ error: 'Failed to save banner to database', details: bannerError.message }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      )
    }

    console.log('Banner generated and saved successfully')

    return new Response(
      JSON.stringify({ 
        success: true, 
        bannerUrl: imageUrl,
        message: 'Banner generated successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error generating banner:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Failed to generate banner', 
        details: error.message 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})