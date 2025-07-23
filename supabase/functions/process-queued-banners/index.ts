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

    console.log('🔄 Processing queued banner generations...')

    // Find banner records that are queued for retry or failed due to rate limits
    const { data: queuedBanners, error: queryError } = await supabaseClient
      .from('article_banners')
      .select('*')
      .in('generation_status', ['queued_for_retry', 'failed'])
      .is('banner_url', null)
      .order('created_at', { ascending: true })
      .limit(5) // Process only 5 at a time to respect rate limits

    if (queryError) {
      throw queryError
    }

    if (!queuedBanners || queuedBanners.length === 0) {
      console.log('✅ No queued banners found')
      return new Response(
        JSON.stringify({ success: true, processed: 0, message: 'No queued banners' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`📋 Found ${queuedBanners.length} queued banners to process`)

    let processed = 0
    let errors = 0

    for (const banner of queuedBanners) {
      try {
        console.log(`🎨 Processing banner for article: ${banner.article_id}`)

        // Call the auto-banner-generation function
        const { data, error } = await supabaseClient.functions.invoke('auto-banner-generation', {
          body: {
            articleId: banner.article_id,
            customerId: banner.customer_id,
            userId: banner.user_id
          }
        })

        if (error) {
          console.error(`❌ Failed to process banner ${banner.id}:`, error)
          errors++
          continue
        }

        if (data?.success && !data?.queued) {
          console.log(`✅ Successfully processed banner for article: ${banner.article_id}`)
          processed++
        } else if (data?.queued) {
          console.log(`⏳ Banner still queued for article: ${banner.article_id}`)
        } else {
          console.error(`❌ Unexpected response for banner ${banner.id}:`, data)
          errors++
        }

        // Add a small delay between requests to respect rate limits  
        await new Promise(resolve => setTimeout(resolve, 2000))

      } catch (error) {
        console.error(`❌ Error processing banner ${banner.id}:`, error)
        errors++
      }
    }

    console.log(`🏁 Processing complete: ${processed}/${queuedBanners.length} successful, ${errors} errors`)

    return new Response(
      JSON.stringify({ 
        success: true, 
        total: queuedBanners.length,
        processed,
        errors 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Error processing queued banners:', error)
    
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