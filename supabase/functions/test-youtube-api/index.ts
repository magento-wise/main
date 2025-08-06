import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    console.log('🧪 Testing YouTube API setup...')

    // Step 1: Check if we have YouTube API keys
    const { data: apiKeys, error: keysError } = await supabase
      .from('youtube_api_keys')
      .select('api_key, is_active, last_used_at')
      .eq('is_active', true)
      .order('last_used_at', { ascending: false })
      .limit(5)

    if (keysError) {
      console.error('❌ Error fetching YouTube API keys:', keysError)
      return new Response(JSON.stringify({ 
        error: 'Failed to fetch YouTube API keys', 
        details: keysError.message 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    console.log('📊 Found API keys:', apiKeys?.length || 0)

    if (!apiKeys || apiKeys.length === 0) {
      return new Response(JSON.stringify({ 
        error: 'No active YouTube API keys found',
        suggestion: 'Add API keys to youtube_api_keys table'
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Step 2: Test the first API key
    const testApiKey = apiKeys[0].api_key
    console.log('🔑 Testing API key:', testApiKey.substring(0, 10) + '...')

    // Test with a simple channel request
    const testChannelId = 'UC_x5XG1OV2P6uZZ5FSM9Ttw' // Google Developers channel
    const testResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${testChannelId}&key=${testApiKey}`
    )

    console.log('📡 Test response status:', testResponse.status)

    if (!testResponse.ok) {
      const errorText = await testResponse.text()
      console.error('❌ YouTube API test failed:', {
        status: testResponse.status,
        statusText: testResponse.statusText,
        error: errorText
      })
      
      return new Response(JSON.stringify({ 
        error: 'YouTube API key validation failed',
        status: testResponse.status,
        details: errorText
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const testData = await testResponse.json()
    
    if (testData.error) {
      console.error('❌ YouTube API returned error:', testData.error)
      return new Response(JSON.stringify({ 
        error: 'YouTube API error',
        details: testData.error
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    console.log('✅ YouTube API test successful')

    // Step 3: Check if we have any channels to test with
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('channel_id, channel_name, customer_id')
      .limit(5)

    if (channelsError) {
      console.error('❌ Error fetching channels:', channelsError)
      return new Response(JSON.stringify({ 
        error: 'Failed to fetch channels',
        details: channelsError.message
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    console.log('📺 Found channels:', channels?.length || 0)

    // Step 4: Test with a real channel if available
    let channelTestResult = null
    if (channels && channels.length > 0) {
      const testChannel = channels[0]
      console.log('🧪 Testing with real channel:', testChannel.channel_name)
      
      const channelResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&id=${testChannel.channel_id}&key=${testApiKey}`
      )

      if (channelResponse.ok) {
        const channelData = await channelResponse.json()
        if (!channelData.error && channelData.items && channelData.items.length > 0) {
          const channel = channelData.items[0]
          channelTestResult = {
            channel_id: testChannel.channel_id,
            channel_name: channel.snippet?.title || testChannel.channel_name,
            uploads_playlist_id: channel.contentDetails?.relatedPlaylists?.uploads,
            subscriber_count: channel.statistics?.subscriberCount,
            video_count: channel.statistics?.videoCount
          }
          console.log('✅ Real channel test successful:', channelTestResult)
        }
      }
    }

    const result = {
      success: true,
      message: 'YouTube API test completed successfully',
      data: {
        api_keys_found: apiKeys.length,
        test_api_key: testApiKey.substring(0, 10) + '...',
        channels_found: channels?.length || 0,
        channel_test: channelTestResult
      }
    }

    console.log('✅ Test completed successfully:', result)

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('❌ Test function error:', error)
    return new Response(JSON.stringify({ 
      error: 'Test function failed',
      details: error.message 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}) 