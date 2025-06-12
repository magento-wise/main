
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { YouTubeApiManager } from './youtube-api-manager.ts'
import { TranscriptExtractor } from './transcript-extractor.ts'
import { ContentProcessor } from './content-processor.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🎬 Starting YouTube monitoring cycle...')

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Initialize managers
    const apiManager = new YouTubeApiManager(supabase)
    const transcriptExtractor = new TranscriptExtractor(apiManager)
    const contentProcessor = new ContentProcessor(supabase)

    // Get system configuration
    const { data: config } = await supabase
      .from('system_config')
      .select('*')
      .single()

    if (!config?.enable_auto_monitoring) {
      console.log('⏸️ Auto monitoring is disabled')
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'Monitoring disabled',
        processed: 0 
      }), { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Get active channels for monitoring
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select(`
        *,
        customers!inner(
          id, email, full_name, strategy_settings,
          audience_challenges, audience_aspirations
        )
      `)
      .eq('active_status', true)
      .eq('monitoring_enabled', true)

    if (channelsError) {
      throw new Error(`Failed to fetch channels: ${channelsError.message}`)
    }

    console.log(`📺 Found ${channels?.length || 0} channels to monitor`)

    let totalProcessed = 0
    const results = []

    // Process each channel
    for (const channel of channels || []) {
      try {
        console.log(`🔍 Monitoring channel: ${channel.channel_name}`)
        
        // Get recent videos from channel
        const videos = await apiManager.getRecentVideos(
          channel.channel_id,
          channel.last_checked_at,
          channel.min_views_threshold || 1000
        )

        console.log(`📹 Found ${videos.length} new videos for ${channel.channel_name}`)

        // Process each video
        for (const video of videos) {
          try {
            // Check if already processed
            const { data: existing } = await supabase
              .from('content_queue')
              .select('id')
              .eq('video_id', video.id)
              .eq('client_id', channel.customer_id)
              .single()

            if (existing) {
              console.log(`⏭️ Video ${video.id} already in queue`)
              continue
            }

            // Extract transcript
            console.log(`📝 Extracting transcript for video: ${video.title}`)
            const transcript = await transcriptExtractor.extractTranscript(video.id)

            if (!transcript || transcript.length < 500) {
              console.log(`⚠️ Transcript too short or unavailable for ${video.id}`)
              continue
            }

            // Generate topic and priority
            const topic = await contentProcessor.generateTopic(video.title, transcript)
            const priority = contentProcessor.calculatePriority(
              video.statistics.viewCount,
              video.statistics.likeCount,
              video.publishedAt,
              channel.processing_priority || 3
            )

            // Add to content queue
            const { error: queueError } = await supabase
              .from('content_queue')
              .insert({
                client_id: channel.customer_id,
                channel_id: channel.channel_id,
                channel: channel.channel_name,
                video_id: video.id,
                video_title: video.title,
                video_url: `https://www.youtube.com/watch?v=${video.id}`,
                video_duration: video.contentDetails?.duration || 0,
                video_views: parseInt(video.statistics.viewCount) || 0,
                transcript: transcript,
                topic: topic,
                priority: priority,
                status: 'pending',
                scheduled_for: new Date(),
                transcript_quality_score: transcript.length / 1000, // Simple quality metric
                content_length_target: channel.customers?.strategy_settings?.contentLength || 'medium'
              })

            if (queueError) {
              console.error(`❌ Failed to queue video ${video.id}:`, queueError)
              continue
            }

            totalProcessed++
            console.log(`✅ Queued video: ${video.title}`)

          } catch (videoError) {
            console.error(`❌ Error processing video ${video.id}:`, videoError)
            continue
          }
        }

        // Update channel last checked time and last video processed
        const latestVideo = videos[0]
        await supabase
          .from('youtube_channels')
          .update({
            last_checked_at: new Date().toISOString(),
            last_video_processed: latestVideo?.id || channel.last_video_processed
          })
          .eq('id', channel.id)

        results.push({
          channel: channel.channel_name,
          videosFound: videos.length,
          videosQueued: videos.length
        })

      } catch (channelError) {
        console.error(`❌ Error processing channel ${channel.channel_name}:`, channelError)
        results.push({
          channel: channel.channel_name,
          error: channelError.message
        })
      }
    }

    // Update global check time
    await supabase
      .from('system_config')
      .update({ last_global_check: new Date().toISOString() })
      .eq('id', config.id)

    console.log(`🎉 Monitoring cycle complete. Processed ${totalProcessed} videos`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: totalProcessed,
        results: results,
        message: `Successfully processed ${totalProcessed} videos from ${channels?.length || 0} channels`
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ YouTube monitoring failed:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to monitor YouTube channels',
        success: false 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
