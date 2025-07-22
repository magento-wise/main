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
      
      // Handle specific quota exhaustion error
      if (apiSelectionResponse.data?.quotaExhausted) {
        return new Response(
          JSON.stringify({ 
            error: 'All YouTube API keys have exceeded their daily quota. Please wait until tomorrow or add new API keys.' 
          }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      
      return new Response(
        JSON.stringify({ error: 'No valid YouTube API keys available' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { primaryKey, fallbackKeys, selectedKeyId } = apiSelectionResponse.data
    const allKeys = [{ apiKey: primaryKey, keyId: selectedKeyId }, ...fallbackKeys.map(key => ({ apiKey: key, keyId: null }))]
    
    console.log(`🔑 Using primary key with ${fallbackKeys.length} fallbacks`)

    let youtubeData = null
    let usedKeyId = null
    let lastError = null

    // Try primary key first, then fallbacks
    for (const keyInfo of allKeys) {
      try {
        console.log(`🔄 Attempting with API key`)
        
        const youtubeUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelId}&key=${keyInfo.apiKey}`
        
        const youtubeResponse = await fetch(youtubeUrl)
        
        if (!youtubeResponse.ok) {
          const errorData = await youtubeResponse.json()
          console.error(`❌ YouTube API error:`, errorData)
          
          // Update error count for this key if we have the key ID
          if (keyInfo.keyId) {
            await supabase.rpc('increment_error_count', { 
              key_id: keyInfo.keyId,
              error_msg: `HTTP ${youtubeResponse.status}: ${errorData.error?.message || 'Unknown error'}`
            })
          }
          
          lastError = errorData
          continue // Try next key
        }

        // Success! Parse the response
        youtubeData = await youtubeResponse.json() as YouTubeChannelResponse
        usedKeyId = keyInfo.keyId
        
        // Update successful usage if we have the key ID
        if (keyInfo.keyId) {
          await supabase
            .from('youtube_api_keys')
            .update({ 
              last_used_at: new Date().toISOString(),
              daily_quota_used: supabase.rpc('increment', { x: 2 }) // Channel call costs ~2 units
            })
            .eq('id', keyInfo.keyId)
        }
        
        console.log(`✅ Successfully fetched data`)
        break
        
      } catch (error) {
        console.error(`❌ Error with API key:`, error)
        lastError = error
        
        // Update error count if we have the key ID
        if (keyInfo.keyId) {
          await supabase
            .from('youtube_api_keys')
            .update({ 
              error_count: supabase.rpc('increment', { x: 1 }),
              last_error: error.message
            })
            .eq('id', keyInfo.keyId)
        }
        
        continue // Try next key
      }
    }

    // If all keys failed
    if (!youtubeData) {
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