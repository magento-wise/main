import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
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
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { customerId } = await req.json()

    if (!customerId) {
      return new Response(
        JSON.stringify({ error: 'Customer ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`🧹 Starting account cleanup for customer: ${customerId}`)

    // Get counts before cleanup
    const { data: articleCount } = await supabase
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId)

    const { data: previewCount } = await supabase
      .from('article_previews') 
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId)

    const { data: bannerCount } = await supabase
      .from('article_banners')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId)

    console.log(`📊 Found: ${articleCount?.length || 0} articles, ${previewCount?.length || 0} previews, ${bannerCount?.length || 0} banners`)

    // 1. Delete article banners first (they reference articles)
    const { error: bannersError } = await supabase
      .from('article_banners')
      .delete()
      .eq('customer_id', customerId)

    if (bannersError) {
      throw new Error(`Failed to delete banners: ${bannersError.message}`)
    }

    console.log('✅ Deleted article banners')

    // 2. Delete articles 
    const { error: articlesError } = await supabase
      .from('articles')
      .delete()
      .eq('customer_id', customerId)

    if (articlesError) {
      throw new Error(`Failed to delete articles: ${articlesError.message}`)
    }

    console.log('✅ Deleted articles')

    // 3. Delete article previews
    const { error: previewsError } = await supabase
      .from('article_previews')
      .delete()
      .eq('customer_id', customerId)

    if (previewsError) {
      throw new Error(`Failed to delete previews: ${previewsError.message}`)
    }

    console.log('✅ Deleted article previews')

    // 4. Reset YouTube channels' article counts and last processed video
    const { error: channelsError } = await supabase
      .from('youtube_channels')
      .update({
        articles_generated: 0,
        last_video_processed: null
      })
      .eq('customer_id', customerId)

    if (channelsError) {
      throw new Error(`Failed to reset channels: ${channelsError.message}`)
    }

    console.log('✅ Reset YouTube channels')

    // 5. Clean up any processing queue items for this customer
    const { error: queueError } = await supabase
      .from('content_queue')
      .delete()
      .eq('client_id', customerId)

    if (queueError) {
      console.log('⚠️ No queue items to clean or error:', queueError.message)
    } else {
      console.log('✅ Cleaned content queue')
    }

    // 6. Remove notifications related to articles
    const { error: notificationsError } = await supabase
      .from('notifications')
      .delete()
      .eq('customer_id', customerId)
      .in('type', ['article_preview', 'banner_generation', 'publishing_queue', 'final_approval'])

    if (notificationsError) {
      console.log('⚠️ No notifications to clean or error:', notificationsError.message)
    } else {
      console.log('✅ Cleaned article notifications')
    }

    console.log('🎉 Account cleanup completed successfully!')

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Account cleanup completed successfully',
        summary: {
          articles_deleted: articleCount?.length || 0,
          previews_deleted: previewCount?.length || 0,
          banners_deleted: bannerCount?.length || 0,
          channels_reset: true,
          queue_cleaned: true,
          notifications_cleaned: true
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Account cleanup failed:', error)
    return new Response(
      JSON.stringify({
        error: 'Account cleanup failed',
        details: error.message
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})