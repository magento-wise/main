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

    // Get OpenAI API key from environment
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY')
    if (!openaiApiKey) {
      console.error('OpenAI API key not configured')
      return new Response(
        JSON.stringify({ error: 'OpenAI API key not configured. Please add OPENAI_API_KEY secret.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      )
    }

    // Clean and validate prompt for DALL-E
    const cleanPrompt = prompt.length > 1000 ? prompt.substring(0, 1000) : prompt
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
        model: 'gpt-image-1', // Use the newer, more reliable model
        prompt: cleanPrompt,
        size: '1792x1024',
        quality: 'high',
        output_format: 'png',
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
          model: 'gpt-image-1',
          size: '1792x1024',
          quality: 'high',
          output_format: 'png'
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