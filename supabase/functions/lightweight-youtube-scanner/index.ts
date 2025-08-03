import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ScanPriority {
  HIGH: number;
  MEDIUM: number;
  LOW: number;
}

const SCAN_PRIORITIES: ScanPriority = {
  HIGH: 15,    // Every 15 minutes
  MEDIUM: 30,  // Every 30 minutes
  LOW: 60      // Every 60 minutes
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('🔍 Lightweight YouTube Channel Scanner started')
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing required environment variables')
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    console.log('✅ Supabase client created')

    // Parse request body
    let body
    try {
      body = await req.json()
    } catch {
      body = {}
    }

    const { 
      manual = false, 
      customerId, 
      channelId,
      test = false 
    } = body

    // Test mode
    if (test) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Lightweight scanner is working',
          test: true
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check API quota before starting
    const quotaStatus = await checkApiQuota(supabase)
    if (quotaStatus.low) {
      console.log('⚠️ API quota is low, pausing low-priority channels')
      await pauseLowPriorityChannels(supabase)
      return new Response(
        JSON.stringify({
          success: false,
          message: 'API quota is low, low-priority channels paused',
          quota_remaining: quotaStatus.remaining,
          paused_channels: true
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get channels to scan based on priority and last scan time
    const channelsToScan = await getChannelsToScan(supabase, quotaStatus.remaining)
    
    if (channelsToScan.length === 0) {
      console.log('ℹ️ No channels need scanning at this time')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No channels need scanning',
          channels_scanned: 0
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`🎯 Found ${channelsToScan.length} channels to scan`)

    let totalNewVideos = 0
    let totalApiCalls = 0
    const scanResults = []

    // Scan each channel
    for (const channel of channelsToScan) {
      try {
        console.log(`🔍 Scanning channel: ${channel.channel_name} (Priority: ${channel.scan_priority})`)
        
        const scanResult = await scanChannelForNewVideos(supabase, channel)
        
        if (scanResult.success) {
          totalNewVideos += scanResult.new_videos || 0
          totalApiCalls += 1
          
          scanResults.push({
            channel_id: channel.channel_id,
            channel_name: channel.channel_name,
            new_videos: scanResult.new_videos || 0,
            last_video_published_at: scanResult.last_video_published_at,
            scan_priority: channel.scan_priority
          })

          console.log(`✅ Channel ${channel.channel_name}: ${scanResult.new_videos || 0} new videos found`)
        }

        // Add delay between API calls to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 1000))

      } catch (error) {
        console.error(`❌ Error scanning channel ${channel.channel_name}:`, error)
      }
    }

    // Update system scan status
    await supabase
      .from('system_config')
      .upsert({
        id: 1,
        last_global_check: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })

    console.log(`🎉 Lightweight scanning completed: ${totalNewVideos} new videos found across ${scanResults.length} channels`)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Lightweight scanning completed successfully',
        summary: {
          channels_scanned: scanResults.length,
          total_new_videos: totalNewVideos,
          total_api_calls: totalApiCalls,
          quota_remaining: quotaStatus.remaining
        },
        results: scanResults
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Lightweight YouTube Scanner error:', error)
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

// Check API quota status
async function checkApiQuota(supabase: any) {
  try {
    const { data: quotaData, error } = await supabase.functions.invoke('google-cloud-quota-monitor', {
      body: { check_only: true }
    })

    if (error) {
      console.error('❌ Error checking quota:', error)
      return { remaining: 0, low: true }
    }

    const remaining = quotaData?.quota_remaining || 0
    const low = remaining < 100 // Consider low if less than 100 calls remaining

    return { remaining, low }
  } catch (error) {
    console.error('❌ Error checking quota:', error)
    return { remaining: 0, low: true }
  }
}

// Get channels to scan based on priority and last scan time
async function getChannelsToScan(supabase: any, quotaRemaining: number) {
  const now = new Date()
  const maxChannels = Math.min(quotaRemaining, 20) // Limit based on quota

  const { data: channels, error } = await supabase
    .from('youtube_channels')
    .select(`
      id,
      channel_id,
      channel_name,
      customer_id,
      scan_priority,
      last_scanned_at,
      last_video_published_at,
      active_status
    `)
    .eq('active_status', true)
    .order('last_scanned_at', { ascending: true })
    .limit(maxChannels)

  if (error) {
    console.error('❌ Error fetching channels:', error)
    return []
  }

  // Filter channels that need scanning based on their priority
  return channels.filter((channel: any) => {
    if (!channel.last_scanned_at) return true // Never scanned
    
    const minutesSinceLastScan = (now.getTime() - new Date(channel.last_scanned_at).getTime()) / (1000 * 60)
    const requiredInterval = SCAN_PRIORITIES[channel.scan_priority as keyof ScanPriority] || SCAN_PRIORITIES.MEDIUM
    
    return minutesSinceLastScan >= requiredInterval
  })
}

// Scan a single channel for new videos
async function scanChannelForNewVideos(supabase: any, channel: any) {
  try {
    // Use YouTube Data API to search for latest video
    const apiKey = await getYouTubeApiKey(supabase)
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channel.channel_id}&order=date&maxResults=1&type=video&key=${apiKey}`
    
    const response = await fetch(searchUrl)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(`YouTube API error: ${data.error?.message || 'Unknown error'}`)
    }

    const videos = data.items || []
    let newVideos = 0
    let lastVideoPublishedAt = channel.last_video_published_at

    if (videos.length > 0) {
      const latestVideo = videos[0]
      const videoPublishedAt = new Date(latestVideo.snippet.publishedAt)

      // Check if this video is newer than the last known video
      if (!channel.last_video_published_at || videoPublishedAt > new Date(channel.last_video_published_at)) {
        // Save video details
        await supabase
          .from('youtube_videos')
          .upsert({
            video_id: latestVideo.id.videoId,
            channel_id: channel.id,
            title: latestVideo.snippet.title,
            description: latestVideo.snippet.description,
            published_at: videoPublishedAt.toISOString(),
            thumbnail_url: latestVideo.snippet.thumbnails?.high?.url,
            status: 'new',
            created_at: new Date().toISOString()
          })

        newVideos = 1
        lastVideoPublishedAt = videoPublishedAt.toISOString()

        // Queue for transcription and preview generation
        await queueVideoForProcessing(supabase, latestVideo.id.videoId, channel.id)
      }
    }

    // Update channel scan status
    await supabase
      .from('youtube_channels')
      .update({
        last_scanned_at: new Date().toISOString(),
        last_video_published_at: lastVideoPublishedAt,
        updated_at: new Date().toISOString()
      })
      .eq('id', channel.id)

    return {
      success: true,
      new_videos: newVideos,
      last_video_published_at: lastVideoPublishedAt
    }

  } catch (error) {
    console.error(`❌ Error scanning channel ${channel.channel_name}:`, error)
    return { success: false, error: error.message }
  }
}

// Get YouTube API key
async function getYouTubeApiKey(supabase: any) {
  const { data: apiKey, error } = await supabase
    .from('platform_api_keys')
    .select('api_key')
    .eq('provider', 'youtube')
    .eq('status', 'active')
    .order('last_used_at', { ascending: false })
    .limit(1)
    .single()

  if (error || !apiKey) {
    throw new Error('No valid YouTube API key found')
  }

  return apiKey.api_key
}

// Queue video for processing
async function queueVideoForProcessing(supabase: any, videoId: string, channelId: string) {
  try {
    // Add to processing queue
    await supabase
      .from('article_queue')
      .insert({
        video_id: videoId,
        channel_id: channelId,
        status: 'queued',
        priority: 'normal',
        created_at: new Date().toISOString()
      })

    console.log(`📝 Queued video ${videoId} for processing`)
  } catch (error) {
    console.error('❌ Error queuing video for processing:', error)
  }
}

// Pause low-priority channels when quota is low
async function pauseLowPriorityChannels(supabase: any) {
  try {
    const { error } = await supabase
      .from('youtube_channels')
      .update({ 
        active_status: false,
        pause_reason: 'low_quota',
        updated_at: new Date().toISOString()
      })
      .eq('scan_priority', 'LOW')
      .eq('active_status', true)

    if (error) {
      console.error('❌ Error pausing low-priority channels:', error)
    } else {
      console.log('⏸️ Paused low-priority channels due to low quota')
    }
  } catch (error) {
    console.error('❌ Error pausing channels:', error)
  }
} 