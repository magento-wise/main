import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface YouTubeChannelResponse {
  items: Array<{
    id: string
    snippet: {
      title: string
      description: string
      thumbnails: {
        default: { url: string }
        medium: { url: string }
        high: { url: string }
      }
    }
    statistics: {
      subscriberCount: string
      videoCount: string
    }
  }>
}

interface ChannelData {
  channelId: string
  title: string
  description: string
  avatarUrl: string
  subscriberCount: number
  videoCount: number
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { channelUrl, channelId: providedChannelId, databaseChannelId } = await req.json()

    // Get YouTube API key from environment
    const youtubeApiKey = Deno.env.get('YOUTUBE_API_KEY')
    if (!youtubeApiKey) {
      console.error('❌ YouTube API key not found')
      return new Response(
        JSON.stringify({ error: 'YouTube API key not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    let channelId = providedChannelId

    // Extract channel ID from URL if not provided
    if (!channelId && channelUrl) {
      channelId = extractChannelId(channelUrl)
    }

    if (!channelId) {
      return new Response(
        JSON.stringify({ error: 'Could not extract channel ID from URL' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('🔍 Extracting data for channel ID:', channelId)

    // Fetch channel data from YouTube API
    const channelData = await fetchChannelData(channelId, youtubeApiKey)
    
    if (!channelData) {
      return new Response(
        JSON.stringify({ error: 'Channel not found or API error' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Download and store avatar image
    let storedAvatarUrl = channelData.avatarUrl // Fallback to original URL
    
    try {
      const avatarFileName = `${channelId}-avatar.jpg`
      const avatarResponse = await fetch(channelData.avatarUrl)
      
      if (avatarResponse.ok) {
        const avatarBlob = await avatarResponse.blob()
        const avatarArrayBuffer = await avatarBlob.arrayBuffer()
        
        // Upload to Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('channel-avatars')
          .upload(avatarFileName, avatarArrayBuffer, {
            contentType: 'image/jpeg',
            upsert: true
          })

        if (!uploadError && uploadData) {
          // Get public URL
          const { data: publicUrlData } = supabase.storage
            .from('channel-avatars')
            .getPublicUrl(avatarFileName)
          
          if (publicUrlData?.publicUrl) {
            storedAvatarUrl = publicUrlData.publicUrl
            console.log('✅ Avatar stored successfully:', storedAvatarUrl)
          }
        } else {
          console.warn('⚠️ Failed to store avatar, using original URL:', uploadError)
        }
      }
    } catch (error) {
      console.warn('⚠️ Avatar storage failed, using original URL:', error)
    }

    // Update database with extracted data
    if (databaseChannelId) {
      const { error: updateError } = await supabase
        .from('youtube_channels')
        .update({
          avatar_url: storedAvatarUrl,
          channel_title: channelData.title,
          channel_description: channelData.description,
          subscriber_count: channelData.subscriberCount,
          video_count: channelData.videoCount,
          avatar_extracted_at: new Date().toISOString()
        })
        .eq('id', databaseChannelId)

      if (updateError) {
        console.error('❌ Database update failed:', updateError)
        return new Response(
          JSON.stringify({ error: 'Failed to update database' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      console.log('✅ Channel data updated in database')
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          ...channelData,
          avatarUrl: storedAvatarUrl
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Error in extract-youtube-channel:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

function extractChannelId(url: string): string | null {
  // Handle different YouTube URL formats
  const patterns = [
    /youtube\.com\/channel\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/c\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/user\/([a-zA-Z0-9_-]+)/,
    /youtube\.com\/@([a-zA-Z0-9_.-]+)/,
    /youtu\.be\/channel\/([a-zA-Z0-9_-]+)/
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) {
      return match[1]
    }
  }

  return null
}

async function fetchChannelData(channelId: string, apiKey: string): Promise<ChannelData | null> {
  try {
    // Try different API calls for different channel ID formats
    let apiUrl: string
    
    // If it looks like a handle (@username), use search first
    if (channelId.startsWith('@') || !channelId.startsWith('UC')) {
      const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(channelId)}&key=${apiKey}&maxResults=1`
      const searchResponse = await fetch(searchUrl)
      
      if (searchResponse.ok) {
        const searchData = await searchResponse.json()
        if (searchData.items && searchData.items.length > 0) {
          channelId = searchData.items[0].snippet.channelId
        }
      }
    }

    // Now get detailed channel information
    apiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${apiKey}`
    
    const response = await fetch(apiUrl)
    
    if (!response.ok) {
      console.error('❌ YouTube API error:', response.status, await response.text())
      return null
    }

    const data: YouTubeChannelResponse = await response.json()
    
    if (!data.items || data.items.length === 0) {
      console.error('❌ No channel found with ID:', channelId)
      return null
    }

    const channel = data.items[0]
    
    return {
      channelId: channel.id,
      title: channel.snippet.title,
      description: channel.snippet.description,
      avatarUrl: channel.snippet.thumbnails.high?.url || channel.snippet.thumbnails.medium?.url || channel.snippet.thumbnails.default?.url,
      subscriberCount: parseInt(channel.statistics.subscriberCount || '0'),
      videoCount: parseInt(channel.statistics.videoCount || '0')
    }
    
  } catch (error) {
    console.error('❌ Error fetching channel data:', error)
    return null
  }
}