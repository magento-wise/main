import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { YouTubeApiManager } from './youtube-api-manager.ts'
import { generateArticlePreview } from './article-generator.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  // Simple fallback response to test if function is reachable
  if (req.url.includes('test=true')) {
    console.log('🧪 Simple test response')
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Function is reachable',
        test: true
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  try {
    console.log('🚀 YouTube monitor function started')
    
    // Check environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('❌ Missing environment variables:', { supabaseUrl: !!supabaseUrl, supabaseServiceKey: !!supabaseServiceKey })
      throw new Error('Missing required environment variables')
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    console.log('✅ Supabase client created successfully')

    // Parse request body with error handling
    let body
    try {
      body = await req.json()
      console.log('📝 Request body parsed:', body)
    } catch (parseError) {
      console.error('❌ Error parsing request body:', parseError)
      throw new Error('Invalid request body')
    }

    const { 
      channelId, 
      customerId, 
      userId, 
      scheduledRun = false, 
      trigger = 'manual',
      previewMode = false,
      manual = false,
      forceLatest = false
    } = body

    console.log(`🎥 YouTube Monitor triggered for channel: ${channelId}`)
    console.log(`👤 User: ${userId}, Customer: ${customerId}`)
    console.log(`⚡ Trigger: ${trigger}, Scheduled: ${scheduledRun}`)
    console.log(`📝 Preview Mode: ${previewMode}, Manual: ${manual}, Force Latest: ${forceLatest}`)

    // Simple test response
    if (body.test) {
      console.log('🧪 Test mode - returning simple response')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Test response - function is working',
          test: true,
          receivedBody: body
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // If previewMode is true, we need to process all channels for the customer
    if (previewMode) {
      console.log('📝 Preview mode enabled - processing all channels for customer')
      return await processAllChannelsForPreview(supabase, customerId, userId, manual, forceLatest)
    }

    // Single channel monitoring (original functionality)
    if (!channelId) {
      throw new Error('Channel ID is required for single channel monitoring')
    }

    // Get channel details
    const { data: channel, error: channelError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('channel_id', channelId)
      .eq('customer_id', customerId)
      .single()

    if (channelError || !channel) {
      throw new Error(`Channel not found: ${channelError?.message || 'Unknown error'}`)
    }

    if (!channel.active_status) {
      console.log('⚠️ Channel is not active, skipping monitoring')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Channel is not active',
          channelId,
          skipped: true
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Use real YouTube API instead of mock mode
    console.log(`🔍 Performing REAL YouTube monitoring for channel: ${channel.channel_name}`)

    const apiManager = new YouTubeApiManager(supabase)
    await apiManager.initialize()

    // Get recent videos from the channel
    const lastChecked = channel.last_checked_at
    const recentVideos = await apiManager.getRecentVideos(
      channel.channel_id, 
      lastChecked, 
      1000, // min views
      forceLatest
    )

    console.log(`📹 Real monitoring result: ${recentVideos.length} videos found`)

    // Update channel monitoring status
    await supabase
      .from('youtube_channels')
      .update({
        monitoring_status: 'active',
        last_checked_at: new Date().toISOString(),
        last_monitoring_error: null,
        next_retry_at: null,
        retry_attempts: 0,
        updated_at: new Date().toISOString()
      })
      .eq('id', channel.id)

    // Process videos and generate previews if any new videos found
    let previewsCreated = 0
    let articlesCreated = 0

    if (recentVideos.length > 0) {
      console.log(`🆕 Found ${recentVideos.length} new videos for processing`)
      
      // Get customer data for preview generation
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('id', customerId)
        .single()

      if (customerError) {
        console.error('Error fetching customer data:', customerError)
        throw new Error('Failed to fetch customer data')
      }

      // Process each video
      for (const video of recentVideos) {
        try {
          // Generate article preview
          const previewData = await generateArticlePreview(video, customer, supabase)
          
          // Create preview in database
          console.log(`🔍 Creating preview with user_id: ${userId}, customer_id: ${customerId}`)
          
          const { data: preview, error: previewError } = await supabase
            .from('article_previews')
            .insert({
              customer_id: customerId,
              user_id: userId,
              video_id: video.video_id,
              channel_name: channel.channel_name,
              video_title: video.title,
              video_url: `https://www.youtube.com/watch?v=${video.video_id}`,
              suggested_title: previewData.suggested_title,
              summary: previewData.summary,
              strategic_value: previewData.strategic_value,
              strategic_fit: previewData.strategic_fit,
              status: 'pending',
              created_at: new Date().toISOString(),
              // Add YouTube metadata
              youtube_upload_date: video.published_at,
              youtube_thumbnail_url: video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url,
              youtube_view_count: video.views,
              youtube_data_fetched_at: new Date().toISOString(),
              video_duration: video.duration
            })
            .select()
            .single()

          if (previewError) {
            console.error('Error creating preview:', previewError)
            continue
          }

          previewsCreated++
          console.log(`✅ Created preview for video: ${video.title}`)

        } catch (error) {
          console.error(`Error processing video ${video.video_id}:`, error)
        }
      }

      // Log the event
      await supabase.from('audit_log').insert({
        action: 'youtube_new_videos_detected',
        table_name: 'youtube_channels',
        record_id: channel.id,
        new_values: {
          channel_id: channelId,
          new_videos_count: recentVideos.length,
          previews_created: previewsCreated,
          trigger: trigger,
          real_mode: true
        }
      })
    }

    // Call monitoring success handler
    await supabase.rpc('handle_monitoring_success', {
      p_channel_id: channelId,
      p_customer_id: customerId
    })

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully monitored channel: ${channel.channel_name}`,
        channelId,
        channelName: channel.channel_name,
        trigger,
        scheduledRun,
        realMode: true,
        videosProcessed: recentVideos.length,
        previewsCreated,
        articlesCreated,
        monitoredAt: new Date().toISOString()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ YouTube monitor error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: 'Failed to monitor YouTube channel'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})

// Function to process all channels for a customer (for preview mode)
async function processAllChannelsForPreview(supabase: any, customerId: string, userId: string, manual: boolean, forceLatest: boolean) {
  console.log(`📝 Processing all channels for customer ${customerId} in preview mode`)
  console.log(`🔍 Parameters: customerId=${customerId}, userId=${userId}, manual=${manual}, forceLatest=${forceLatest}`)

  try {
    // Get all active channels for the customer
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('customer_id', customerId)
      .eq('active_status', true)

    if (channelsError) {
      console.error('❌ Error fetching channels:', channelsError)
      throw new Error(`Failed to fetch channels: ${channelsError.message}`)
    }

  if (!channels || channels.length === 0) {
    return new Response(
      JSON.stringify({
        success: true,
        message: 'No active channels found for customer',
        channelsProcessed: 0,
        previewsCreated: 0,
        articlesCreated: 0
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  console.log(`📺 Found ${channels.length} active channels for processing`)

  // Get customer data
  const { data: customer, error: customerError } = await supabase
    .from('customers')
    .select('*')
    .eq('id', customerId)
    .single()

  if (customerError) {
    throw new Error(`Failed to fetch customer data: ${customerError.message}`)
  }

  const apiManager = new YouTubeApiManager(supabase)
  await apiManager.initialize()

  let totalPreviewsCreated = 0
  let totalArticlesCreated = 0
  let totalVideosProcessed = 0

  // Process each channel
  for (const channel of channels) {
    try {
      console.log(`🔍 Processing channel: ${channel.channel_name}`)

      // Get recent videos from the channel
      const lastChecked = channel.last_checked_at
      const recentVideos = await apiManager.getRecentVideos(
        channel.channel_id, 
        lastChecked, 
        1000, // min views
        forceLatest
      )

      console.log(`📹 Found ${recentVideos.length} videos for channel ${channel.channel_name}`)

      // Process each video
      for (const video of recentVideos) {
        try {
          // Generate article preview
          const previewData = await generateArticlePreview(video, customer, supabase)
          
          // Create preview in database
          const { data: preview, error: previewError } = await supabase
            .from('article_previews')
            .insert({
              customer_id: customerId,
              user_id: userId,
              video_id: video.video_id,
              channel_name: channel.channel_name,
              video_title: video.title,
              video_url: `https://www.youtube.com/watch?v=${video.video_id}`,
              suggested_title: previewData.suggested_title,
              summary: previewData.summary,
              strategic_value: previewData.strategic_value,
              strategic_fit: previewData.strategic_fit,
              status: 'pending',
              created_at: new Date().toISOString(),
              // Add YouTube metadata
              youtube_upload_date: video.published_at,
              youtube_thumbnail_url: video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url,
              youtube_view_count: video.views,
              youtube_data_fetched_at: new Date().toISOString(),
              video_duration: video.duration
            })
            .select()
            .single()

          if (previewError) {
            console.error('Error creating preview:', previewError)
            continue
          }

          totalPreviewsCreated++
          console.log(`✅ Created preview for video: ${video.title}`)

        } catch (error) {
          console.error(`Error processing video ${video.video_id}:`, error)
        }
      }

      totalVideosProcessed += recentVideos.length

      // Update channel monitoring status
      await supabase
        .from('youtube_channels')
        .update({
          monitoring_status: 'active',
          last_checked_at: new Date().toISOString(),
          last_monitoring_error: null,
          next_retry_at: null,
          retry_attempts: 0,
          updated_at: new Date().toISOString()
        })
        .eq('id', channel.id)

    } catch (error) {
      console.error(`Error processing channel ${channel.channel_name}:`, error)
    }
  }

  console.log(`🎉 Preview mode processing complete: ${totalPreviewsCreated} previews created from ${totalVideosProcessed} videos across ${channels.length} channels`)

  return new Response(
    JSON.stringify({
      success: true,
      message: `Successfully processed ${channels.length} channels in preview mode`,
      channelsProcessed: channels.length,
      videosProcessed: totalVideosProcessed,
      previewsCreated: totalPreviewsCreated,
      articlesCreated: totalArticlesCreated,
      processedAt: new Date().toISOString()
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
  } catch (error) {
    console.error('❌ Error in processAllChannelsForPreview:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        stack: error.stack,
        message: 'Error processing channels for preview'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}