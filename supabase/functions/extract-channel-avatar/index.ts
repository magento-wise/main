import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ChannelRequest {
  channelId: string
  customerId: string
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
      viewCount: string
    }
  }>
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { channelId, customerId } = await req.json() as ChannelRequest
    
    if (!channelId) {
      return new Response(
        JSON.stringify({ error: 'Channel ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get smart API key selection for this operation
    const apiSelectionResponse = await supabase.functions.invoke('smart-youtube-api-selector', {
      body: {
        operation: 'channel_extract',
        requiredQuota: 2, // Channel API call costs 1-2 quota units
        fallbackCount: 3
      }
    })

    if (apiSelectionResponse.error || !apiSelectionResponse.data?.success) {
      console.error('Failed to get YouTube API key:', apiSelectionResponse.error)
      return new Response(
        JSON.stringify({ error: 'No valid YouTube API keys available' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { primaryKey, fallbackKeys } = apiSelectionResponse.data
    const allKeys = [primaryKey, ...fallbackKeys]
    
    console.log(`🔑 Using primary key: ${primaryKey.id.substring(0, 8)} with ${fallbackKeys.length} fallbacks`)

    let youtubeData = null
    let usedKeyId = null
    let lastError = null

    // Try primary key first, then fallbacks
    for (const keyInfo of allKeys) {
      try {
        console.log(`🔄 Attempting with key: ${keyInfo.id.substring(0, 8)}`)
        
        const youtubeUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${keyInfo.api_key}`
        
        const youtubeResponse = await fetch(youtubeUrl)
        
        if (!youtubeResponse.ok) {
          const errorData = await youtubeResponse.json()
          console.error(`❌ YouTube API error with key ${keyInfo.id.substring(0, 8)}:`, errorData)
          
          // Update error count for this key
          await supabase
            .from('youtube_api_keys')
            .update({ 
              error_count: (keyInfo.errorCount || 0) + 1,
              last_error: `HTTP ${youtubeResponse.status}: ${errorData.error?.message || 'Unknown error'}`
            })
            .eq('id', keyInfo.id)
          
          lastError = errorData
          
          // If quota exceeded, mark quota as used up
          if (youtubeResponse.status === 403 && errorData.error?.errors?.[0]?.reason === 'quotaExceeded') {
            await supabase
              .from('youtube_api_keys')
              .update({ daily_quota_used: keyInfo.remainingQuota + (keyInfo.dailyQuotaLimit || 10000) })
              .eq('id', keyInfo.id)
          }
          
          continue // Try next key
        }

        // Success! Parse the response
        youtubeData = await youtubeResponse.json() as YouTubeChannelResponse
        usedKeyId = keyInfo.id
        
        // Update successful usage
        await supabase
          .from('youtube_api_keys')
          .update({ 
            last_used_at: new Date().toISOString(),
            daily_quota_used: (keyInfo.daily_quota_used || 0) + 2 // Channel call costs ~2 units
          })
          .eq('id', keyInfo.id)
        
        console.log(`✅ Successfully fetched data with key: ${keyInfo.id.substring(0, 8)}`)
        break
        
      } catch (error) {
        console.error(`❌ Error with key ${keyInfo.id.substring(0, 8)}:`, error)
        lastError = error
        
        // Update error count
        await supabase
          .from('youtube_api_keys')
          .update({ 
            error_count: (keyInfo.errorCount || 0) + 1,
            last_error: error.message
          })
          .eq('id', keyInfo.id)
        
        continue // Try next key
      }
    }

    // If all keys failed
    if (!youtubeData || !usedKeyId) {
      console.error('🚨 All YouTube API keys failed')
      return new Response(
        JSON.stringify({ 
          error: `All YouTube API keys failed. Last error: ${lastError?.error?.message || lastError?.message || 'Unknown error'}` 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!youtubeData.items || youtubeData.items.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Channel not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const channel = youtubeData.items[0]
    const thumbnailUrl = channel.snippet.thumbnails.high?.url || 
                        channel.snippet.thumbnails.medium?.url || 
                        channel.snippet.thumbnails.default?.url

    let avatarUrl = thumbnailUrl

    // Download and store avatar image in Supabase Storage
    if (thumbnailUrl) {
      try {
        const imageResponse = await fetch(thumbnailUrl)
        if (imageResponse.ok) {
          const imageBlob = await imageResponse.blob()
          const fileName = `${channelId}-avatar.jpg`
          
          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('channel-avatars')
            .upload(fileName, imageBlob, {
              contentType: 'image/jpeg',
              upsert: true
            })

          if (!uploadError && uploadData) {
            const { data: { publicUrl } } = supabase.storage
              .from('channel-avatars')
              .getPublicUrl(fileName)
            
            avatarUrl = publicUrl
          }
        }
      } catch (error) {
        console.error('Error storing avatar:', error)
        // Continue with original YouTube URL as fallback
      }
    }

    // Update database with channel metadata
    const { error: updateError } = await supabase
      .from('youtube_channels')
      .update({
        avatar_url: avatarUrl,
        channel_title: channel.snippet.title,
        channel_description: channel.snippet.description,
        subscriber_count: parseInt(channel.statistics.subscriberCount || '0'),
        video_count: parseInt(channel.statistics.videoCount || '0'),
        avatar_extracted_at: new Date().toISOString()
      })
      .eq('channel_id', channelId)
      .eq('customer_id', customerId)

    if (updateError) {
      console.error('Database update error:', updateError)
      return new Response(
        JSON.stringify({ error: 'Failed to update channel data' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({
        success: true,
        channelData: {
          id: channelId,
          title: channel.snippet.title,
          description: channel.snippet.description,
          avatarUrl,
          subscriberCount: parseInt(channel.statistics.subscriberCount || '0'),
          videoCount: parseInt(channel.statistics.videoCount || '0')
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error extracting channel avatar:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})