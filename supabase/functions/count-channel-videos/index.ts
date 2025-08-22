import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface CountVideosRequest {
  channel_id: string;
  channel_name: string;
  user_id: string;
  time_range_days?: number; // Optional, defaults to 30 days
}

interface VideoCountResult {
  total_videos: number;
  filtered_videos: number;
  shorts_count: number;
  regular_videos: number;
  videos_with_transcripts: number;
  videos_meeting_criteria: number;
  duration_settings: any;
  time_range_days: number;
  channel_id: string;
  channel_name: string;
}

// Helper function to get YouTube API key
async function getYouTubeApiKey(supabase: any): Promise<string> {
  console.log('🔍 Getting YouTube API key...')
  
  // Use youtube_api_keys table for YouTube API keys
  try {
    console.log('🔍 Trying youtube_api_keys table...')
    const { data: youtubeKeys, error: youtubeError } = await supabase
      .from('youtube_api_keys')
      .select('api_key')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (!youtubeError && youtubeKeys && youtubeKeys.api_key) {
      console.log('✅ YouTube API key found in youtube_api_keys table')
      return youtubeKeys.api_key
    }
  } catch (error) {
    console.log('⚠️ youtube_api_keys table query failed:', error)
  }

  console.error('❌ No YouTube API keys found in youtube_api_keys table')
  throw new Error('YOUTUBE_API_KEY_MISSING: No active YouTube API keys found. Please add a YouTube API key in the admin settings.')
}

// Helper function to get duration settings
async function getDurationSettings(supabase: any, userId: string) {
  try {
    // Try to get user-specific settings first
    const { data: userSettings } = await supabase
      .from('youtube_duration_settings')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (userSettings) {
      return {
        minDuration: userSettings.min_duration_seconds || 300, // 5 minutes
        maxDuration: userSettings.max_duration_seconds || 3600, // 1 hour
        excludeShorts: userSettings.exclude_shorts || true,
        shortsMaxDuration: userSettings.shorts_max_duration_seconds || 60
      }
    }

    // Try to get global settings
    const { data: globalSettings } = await supabase
      .from('youtube_duration_settings')
      .select('*')
      .is('user_id', null)
      .single()

    if (globalSettings) {
      return {
        minDuration: globalSettings.min_duration_seconds || 300,
        maxDuration: globalSettings.max_duration_seconds || 3600,
        excludeShorts: globalSettings.exclude_shorts || true,
        shortsMaxDuration: globalSettings.shorts_max_duration_seconds || 60
      }
    }
  } catch (error) {
    console.log('⚠️ Could not fetch duration settings, using defaults')
  }

  // Default settings
  return {
    minDuration: 300, // 5 minutes
    maxDuration: 3600, // 1 hour
    excludeShorts: true,
    shortsMaxDuration: 60
  }
}

// Helper function to parse YouTube duration
function parseDuration(duration: string): number {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!match) return 0
  
  const hours = parseInt(match[1] || '0')
  const minutes = parseInt(match[2] || '0')
  const seconds = parseInt(match[3] || '0')
  
  return hours * 3600 + minutes * 60 + seconds
}

// Helper function to filter videos by duration
function filterVideosByDuration(videos: any[], settings: any) {
  const filtered = []
  const shorts = []
  const rejected = []

  for (const video of videos) {
    const duration = parseDuration(video.contentDetails?.duration || 'PT0S')
    const isShort = duration <= settings.shortsMaxDuration
    
    // Check if it's a short and we're excluding shorts
    if (isShort && settings.excludeShorts) {
      shorts.push({ ...video, reason: 'short', duration })
      continue
    }
    
    // Check duration limits
    if (duration < settings.minDuration || duration > settings.maxDuration) {
      rejected.push({ ...video, reason: 'duration', duration })
      continue
    }
    
    filtered.push({ ...video, duration })
  }

  return { filtered, shorts, rejected }
}

// Main function to count videos from YouTube API
async function countChannelVideos(channelId: string, apiKey: string, timeRangeDays: number = 30): Promise<any> {
  console.log(`🎬 Counting videos for channel ${channelId} in last ${timeRangeDays} days...`)
  
  try {
    // Get channel's upload playlist ID
    const channelResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&id=${channelId}&key=${apiKey}`
    )

    if (!channelResponse.ok) {
      const errorText = await channelResponse.text()
      throw new Error(`Failed to get channel details: ${channelResponse.status} - ${errorText}`)
    }

    const channelData = await channelResponse.json()
    if (!channelData.items || channelData.items.length === 0) {
      throw new Error('Channel not found')
    }

    const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads
    console.log(`📺 Found uploads playlist: ${uploadsPlaylistId}`)

    // Calculate date range
    const now = new Date()
    const startDate = new Date(now.getTime() - (timeRangeDays * 24 * 60 * 60 * 1000))
    const startDateISO = startDate.toISOString()

    // Get videos from uploads playlist
    let allVideos: any[] = []
    let nextPageToken = null
    let pageCount = 0
    const maxPages = 10 // Limit to prevent quota issues

    do {
      pageCount++
      console.log(`📄 Fetching page ${pageCount} of videos...`)
      
      const playlistUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${uploadsPlaylistId}&maxResults=50&key=${apiKey}${nextPageToken ? `&pageToken=${nextPageToken}` : ''}`
      
      const playlistResponse = await fetch(playlistUrl)
      if (!playlistResponse.ok) {
        const errorText = await playlistResponse.text()
        throw new Error(`Failed to get playlist items: ${playlistResponse.status} - ${errorText}`)
      }

      const playlistData = await playlistResponse.json()
      
      // Filter videos by published date
      const recentVideos = playlistData.items.filter((item: any) => {
        const publishedAt = new Date(item.snippet.publishedAt)
        return publishedAt >= startDate
      })

      allVideos.push(...recentVideos)
      nextPageToken = playlistData.nextPageToken

      // Stop if we've reached the time range or max pages
      if (recentVideos.length < 50 || pageCount >= maxPages) {
        break
      }

    } while (nextPageToken)

    console.log(`📊 Found ${allVideos.length} videos in the last ${timeRangeDays} days`)

    // Get detailed video information including duration
    const videoIds = allVideos.map(video => video.contentDetails.videoId).slice(0, 50) // Limit to 50 videos to avoid quota issues
    const videoDetailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${videoIds.join(',')}&key=${apiKey}`
    
    const videoDetailsResponse = await fetch(videoDetailsUrl)
    if (!videoDetailsResponse.ok) {
      const errorText = await videoDetailsResponse.text()
      throw new Error(`Failed to get video details: ${videoDetailsResponse.status} - ${errorText}`)
    }

    const videoDetailsData = await videoDetailsResponse.json()
    const videosWithDetails = videoDetailsData.items || []

    console.log(`📊 Retrieved details for ${videosWithDetails.length} videos`)

    return {
      totalVideos: allVideos.length,
      videosWithDetails,
      timeRangeDays
    }

  } catch (error) {
    console.error('❌ Error counting channel videos:', error)
    throw error
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { channel_id, channel_name, user_id, time_range_days = 30 }: CountVideosRequest = await req.json()

    if (!channel_id || !channel_name || !user_id) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: 'Missing required parameters: channel_id, channel_name, user_id' 
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`🔍 Counting videos for channel: ${channel_name} (${channel_id})`)

    try {
      // Get YouTube API key
      console.log('🔑 Getting YouTube API key...')
      const apiKey = await getYouTubeApiKey(supabase)
      console.log('✅ YouTube API key obtained successfully')
      
      // Get duration settings
      console.log('⚙️ Getting duration settings...')
      const durationSettings = await getDurationSettings(supabase, user_id)
      console.log('✅ Duration settings loaded:', durationSettings)
      
      // Count videos from YouTube API
      const videoData = await countChannelVideos(channel_id, apiKey, time_range_days)
      
      // Filter videos by duration criteria
      const { filtered, shorts, rejected } = filterVideosByDuration(videoData.videosWithDetails, durationSettings)
      
      // Count videos with transcripts (we'll estimate this based on video length)
      const videosWithTranscripts = filtered.filter(video => video.duration > 120).length // Videos longer than 2 minutes likely have transcripts
      
      const result: VideoCountResult = {
        total_videos: videoData.totalVideos,
        filtered_videos: filtered.length,
        shorts_count: shorts.length,
        regular_videos: filtered.length,
        videos_with_transcripts: videosWithTranscripts,
        videos_meeting_criteria: filtered.length,
        duration_settings: durationSettings,
        time_range_days: time_range_days,
        channel_id: channel_id,
        channel_name: channel_name
      }

      console.log('📊 Video count results:', result)

      // Store the count in the channel metadata for future reference
      const { data: channel } = await supabase
        .from('youtube_channels')
        .select('metadata')
        .eq('channel_id', channel_id)
        .eq('user_id', user_id)
        .single()

      if (channel) {
        const updatedMetadata = {
          ...channel.metadata,
          video_count_data: {
            ...result,
            last_updated: new Date().toISOString(),
            source: 'youtube_api'
          }
        }

        await supabase
          .from('youtube_channels')
          .update({ metadata: updatedMetadata })
          .eq('channel_id', channel_id)
          .eq('user_id', user_id)
      }

      return new Response(JSON.stringify({ 
        success: true, 
        data: result 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });

    } catch (processingError) {
      console.error('❌ Video counting error:', processingError)
      
      // Provide more specific error responses
      let errorMessage = processingError.message;
      let suggestion = 'Try again later';
      let statusCode = 500;
      
      if (errorMessage.includes('YOUTUBE_API_KEY_MISSING')) {
        statusCode = 503; // Service Unavailable
        suggestion = 'YouTube API keys need to be configured. Please contact administrator.';
        errorMessage = 'YouTube API service is not configured';
      } else if (errorMessage.includes('API key')) {
        statusCode = 503;
        suggestion = 'Check YouTube API keys in admin settings';
      } else if (errorMessage.includes('quota')) {
        statusCode = 429; // Too Many Requests
        suggestion = 'YouTube API quota exceeded. Please try again later.';
      }
      
      return new Response(JSON.stringify({ 
        success: false, 
        error: errorMessage,
        suggestion: suggestion,
        errorType: 'API_ERROR'
      }), {
        status: statusCode,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

  } catch (error) {
    console.error('❌ Count Channel Videos Error:', error)
    
    return new Response(JSON.stringify({ 
      success: false, 
      error: error.message || 'Internal server error',
      errorType: error.name || 'UnknownError'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
