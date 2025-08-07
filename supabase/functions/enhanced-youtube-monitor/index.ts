import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface MonitoringConfig {
  batchSize: number;
  rateLimitPerMinute: number;
  maxConcurrentChannels: number;
  emergencyBackoff: boolean;
}

interface ChannelProcessingResult {
  channelId: string;
  channelName: string;
  newVideos: number;
  errors: string[];
  processingTime: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    })
  }

  try {
    console.log('🚀 Enhanced YouTube monitor function started')
    
    // Check environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('❌ Missing environment variables')
      throw new Error('Missing required environment variables')
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    console.log('✅ Supabase client created successfully')

    // Parse request body
    let body
    try {
      body = await req.json()
      console.log('📝 Request body parsed:', body)
    } catch (parseError) {
      console.error('❌ Error parsing request body:', parseError)
      throw new Error('Invalid request body')
    }

    const { 
      priority = 'normal',
      forceCheck = false,
      maxChannels = null
    } = body

    // Get monitoring configuration
    const config: MonitoringConfig = {
      batchSize: parseInt(Deno.env.get('MONITOR_BATCH_SIZE') ?? '10'),
      rateLimitPerMinute: parseInt(Deno.env.get('RATE_LIMIT_PER_MINUTE') ?? '100'),
      maxConcurrentChannels: parseInt(Deno.env.get('MAX_CONCURRENT_CHANNELS') ?? '5'),
      emergencyBackoff: Deno.env.get('EMERGENCY_BACKOFF') === 'true'
    }

    // Override with request parameters
    if (maxChannels) {
      config.batchSize = Math.min(maxChannels, config.batchSize)
    }

    console.log('🔧 Monitoring configuration:', config)

    // Get channels ready for monitoring with smart prioritization
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('is_active', true)
      .lte('next_check_at', new Date().toISOString())
      .order('priority', { ascending: true }) // High priority first
      .order('last_checked_at', { ascending: true, nullsFirst: true })
      .limit(config.batchSize)

    if (channelsError) {
      console.error('❌ Error fetching channels:', channelsError)
      throw new Error(`Failed to fetch channels: ${channelsError.message}`)
    }

    console.log(`📊 Found ${channels?.length || 0} channels ready for monitoring`)

    if (!channels || channels.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No channels need monitoring at this time',
          channels_processed: 0,
          next_run: new Date(Date.now() + 15 * 60 * 1000).toISOString()
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Process channels in batches with concurrent processing
    const results: ChannelProcessingResult[] = []
    const startTime = Date.now()

    for (let i = 0; i < channels.length; i += config.maxConcurrentChannels) {
      const batch = channels.slice(i, i + config.maxConcurrentChannels)
      
      console.log(`🔄 Processing batch ${Math.floor(i / config.maxConcurrentChannels) + 1}/${Math.ceil(channels.length / config.maxConcurrentChannels)}`)
      
      const batchPromises = batch.map(channel => 
        processChannelEnhanced(channel, supabase, config)
      )
      
      const batchResults = await Promise.allSettled(batchPromises)
      
      // Process results
      batchResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          results.push(result.value)
        } else {
          console.error(`❌ Channel processing failed:`, result.reason)
          results.push({
            channelId: batch[index].channel_id,
            channelName: batch[index].title,
            newVideos: 0,
            errors: [result.reason?.message || 'Unknown error'],
            processingTime: 0
          })
        }
      })
      
      // Rate limiting between batches
      if (i + config.maxConcurrentChannels < channels.length) {
        const delay = Math.max(1000, (60 * 1000) / config.rateLimitPerMinute)
        console.log(`⏳ Rate limiting: waiting ${delay}ms`)
        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }

    // Calculate summary statistics
    const totalNewVideos = results.reduce((sum, r) => sum + r.newVideos, 0)
    const successfulChannels = results.filter(r => r.errors.length === 0).length
    const failedChannels = results.filter(r => r.errors.length > 0).length
    const totalProcessingTime = Date.now() - startTime

    // Update system analytics
    await supabase.rpc('update_system_analytics', {
      p_metric_name: 'channel_monitoring_session',
      p_metric_value: totalNewVideos,
      p_metric_data: {
        channels_processed: channels.length,
        successful_channels: successfulChannels,
        failed_channels: failedChannels,
        total_processing_time_ms: totalProcessingTime,
        avg_processing_time_ms: totalProcessingTime / channels.length
      }
    })

    console.log('📊 Monitoring session completed:', {
      channels_processed: channels.length,
      successful: successfulChannels,
      failed: failedChannels,
      total_new_videos: totalNewVideos,
      processing_time_ms: totalProcessingTime
    })

    return new Response(
      JSON.stringify({
        success: true,
        channels_processed: channels.length,
        successful: successfulChannels,
        failed: failedChannels,
        total_new_videos: totalNewVideos,
        processing_time_ms: totalProcessingTime,
        results: results,
        next_run: new Date(Date.now() + 15 * 60 * 1000).toISOString()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Enhanced YouTube monitor error:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

async function processChannelEnhanced(channel: any, supabase: any, config: MonitoringConfig): Promise<ChannelProcessingResult> {
  const startTime = Date.now()
  const errors: string[] = []
  let newVideos = 0

  try {
    console.log(`🔄 Processing channel: ${channel.title}`)

    // Get YouTube API key with rotation
    const apiKey = await getRotatedYouTubeAPIKey(supabase)
    
    // Fetch latest videos with enhanced filtering
    const videosResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/search?` +
      `part=snippet&channelId=${channel.channel_id}&` +
      `order=date&type=video&maxResults=50&` +
      `publishedAfter=${getLastCheckedISO(channel)}&` +
      `key=${apiKey}`
    )

    if (!videosResponse.ok) {
      const errorText = await videosResponse.text()
      throw new Error(`YouTube API error: ${videosResponse.status} - ${errorText}`)
    }

    const videosData = await videosResponse.json()
    
    // Process each video
    for (const item of videosData.items || []) {
      try {
        const shouldProcess = await shouldProcessVideoEnhanced(item, channel, supabase)
        
        if (shouldProcess.qualifies) {
          const queueResult = await supabase.rpc('queue_video_for_processing', {
            p_video_id: item.id.videoId,
            p_channel_id: channel.channel_id,
            p_title: item.snippet.title,
            p_description: item.snippet.description,
            p_duration_seconds: 0, // Will be fetched separately
            p_published_at: item.snippet.publishedAt,
            p_view_count: 0, // Will be fetched separately
            p_priority: channel.priority
          })

          if (queueResult.error) {
            console.error(`❌ Error queuing video ${item.id.videoId}:`, queueResult.error)
            errors.push(`Failed to queue video ${item.id.videoId}: ${queueResult.error.message}`)
          } else {
            newVideos++
            console.log(`✅ Queued video: ${item.snippet.title}`)
          }
        } else {
          console.log(`🚫 Skipped video: ${item.snippet.title} - ${shouldProcess.reason}`)
        }
      } catch (videoError) {
        console.error(`❌ Error processing video ${item.id.videoId}:`, videoError)
        errors.push(`Video processing error: ${videoError.message}`)
      }
    }

    // Update channel monitoring status
    const nextCheckTime = calculateNextCheckTime(channel)
    await supabase
      .from('youtube_channels')
      .update({
        last_checked_at: new Date().toISOString(),
        next_check_at: nextCheckTime,
        total_videos_processed: (channel.total_videos_processed || 0) + newVideos,
        successful_extractions: channel.successful_extractions || 0,
        failed_extractions: errors.length > 0 ? (channel.failed_extractions || 0) + 1 : channel.failed_extractions || 0,
        last_error_message: errors.length > 0 ? errors.join('; ') : null,
        consecutive_failures: errors.length > 0 ? (channel.consecutive_failures || 0) + 1 : 0,
        avg_processing_time_seconds: (channel.avg_processing_time_seconds || 0) * 0.9 + (Date.now() - startTime) / 1000 * 0.1, // Moving average
        updated_at: new Date().toISOString()
      })
      .eq('id', channel.id)

    console.log(`✅ Channel ${channel.title}: ${newVideos} new videos queued`)

  } catch (error) {
    console.error(`❌ Error processing channel ${channel.title}:`, error)
    errors.push(error.message)
    
    // Update channel with error info
    await supabase
      .from('youtube_channels')
      .update({
        last_error_message: error.message,
        failed_extractions: (channel.failed_extractions || 0) + 1,
        consecutive_failures: (channel.consecutive_failures || 0) + 1,
        next_check_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // Retry in 1 hour
        updated_at: new Date().toISOString()
      })
      .eq('id', channel.id)
  }

  return {
    channelId: channel.channel_id,
    channelName: channel.title,
    newVideos,
    errors,
    processingTime: Date.now() - startTime
  }
}

async function shouldProcessVideoEnhanced(videoItem: any, channel: any, supabase: any) {
  try {
    // Get detailed video information
    const videoDetails = await getVideoDetails(videoItem.id.videoId, supabase)
    
    if (!videoDetails) {
      return { qualifies: false, reason: 'Could not fetch video details' }
    }

    // Check qualification with enhanced criteria
    const qualification = await supabase.rpc('check_video_qualification_enhanced', {
      p_video_id: videoItem.id.videoId,
      p_duration_seconds: videoDetails.duration_seconds || 0,
      p_language: 'en', // Default, will be detected during extraction
      p_published_at: videoItem.snippet.publishedAt,
      p_view_count: videoDetails.view_count || 0,
      p_channel_id: channel.channel_id
    })

    if (qualification.error) {
      return { qualifies: false, reason: `Qualification check failed: ${qualification.error.message}` }
    }

    return qualification.data || qualification

  } catch (error) {
    console.error('Error in shouldProcessVideoEnhanced:', error)
    return { qualifies: false, reason: `Error checking qualification: ${error.message}` }
  }
}

async function getVideoDetails(videoId: string, supabase: any) {
  try {
    // Check if we already have the video in our database
    const { data: existingVideo } = await supabase
      .from('videos')
      .select('*')
      .eq('video_id', videoId)
      .single()

    if (existingVideo) {
      return existingVideo
    }

    // If not in database, return basic info
    return {
      video_id: videoId,
      duration_seconds: 0,
      view_count: 0
    }

  } catch (error) {
    console.error('Error getting video details:', error)
    return null
  }
}

async function getRotatedYouTubeAPIKey(supabase: any): Promise<string> {
  try {
    // Get API key from user_api_keys table with rotation
    const { data: apiKeys, error } = await supabase
      .from('user_api_keys')
      .select('api_key, last_used, usage_count')
      .eq('service', 'youtube')
      .eq('is_active', true)
      .order('last_used', { ascending: true })
      .limit(1)

    if (error || !apiKeys || apiKeys.length === 0) {
      // Fallback to environment variable
      const fallbackKey = Deno.env.get('YOUTUBE_API_KEY')
      if (!fallbackKey) {
        throw new Error('No YouTube API key available')
      }
      return fallbackKey
    }

    const selectedKey = apiKeys[0]

    // Update usage count
    await supabase
      .from('user_api_keys')
      .update({
        last_used: new Date().toISOString(),
        usage_count: (selectedKey.usage_count || 0) + 1
      })
      .eq('api_key', selectedKey.api_key)

    return selectedKey.api_key

  } catch (error) {
    console.error('Error getting rotated API key:', error)
    const fallbackKey = Deno.env.get('YOUTUBE_API_KEY')
    if (!fallbackKey) {
      throw new Error('No YouTube API key available')
    }
    return fallbackKey
  }
}

function getLastCheckedISO(channel: any): string {
  if (channel.last_checked_at) {
    return new Date(channel.last_checked_at).toISOString()
  }
  // Default to 7 days ago if never checked
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
}

function calculateNextCheckTime(channel: any): string {
  const frequency = channel.monitoring_frequency || 15
  const nextCheck = new Date(Date.now() + frequency * 60 * 1000)
  return nextCheck.toISOString()
}
