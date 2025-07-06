import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'
import { HfInference } from 'https://esm.sh/@huggingface/inference@2.3.2'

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

    // Get Hugging Face token from environment
    const hfToken = Deno.env.get('HUGGING_FACE_ACCESS_TOKEN')
    if (!hfToken) {
      console.error('Hugging Face API token not configured')
      return new Response(
        JSON.stringify({ error: 'Hugging Face API token not configured. Please add HUGGING_FACE_ACCESS_TOKEN secret.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      )
    }

    console.log('Generating banner with prompt:', prompt)

    // Initialize Hugging Face client
    const hf = new HfInference(hfToken)

    // Generate image using FLUX model
    const image = await hf.textToImage({
      inputs: prompt,
      model: 'black-forest-labs/FLUX.1-schnell',
    })

    // Convert the blob to a base64 string
    const arrayBuffer = await image.arrayBuffer()
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)))
    const imageUrl = `data:image/png;base64,${base64}`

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
        ai_service_used: 'huggingface-flux',
        generation_status: 'completed',
        generation_started_at: new Date().toISOString(),
        generation_completed_at: new Date().toISOString(),
        generation_settings: {
          model: 'black-forest-labs/FLUX.1-schnell',
          format: 'png'
        },
        banner_width: 1024,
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