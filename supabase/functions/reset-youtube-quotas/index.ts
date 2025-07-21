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

    console.log('🔄 Starting manual YouTube monitoring reset...')

    // 1. Reset YouTube API quota status
    const { data: apiKeys, error: apiError } = await supabase
      .from('api_key_validations')
      .select('*')
      .eq('api_provider', 'youtube')

    if (apiError) {
      throw new Error(`Failed to get API keys: ${apiError.message}`)
    }

    console.log(`Found ${apiKeys?.length || 0} YouTube API keys`)

    // 2. Get all channels that need monitoring for Yacov's customer
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('customer_id', '543ee13b-2aee-46c0-bfde-c3ec127f6af0')
      .eq('monitoring_enabled', true)
      .eq('active_status', true)

    if (channelsError) {
      throw new Error(`Failed to get channels: ${channelsError.message}`)
    }

    console.log(`Found ${channels?.length || 0} channels to monitor`)

    // 3. Process channels with different API keys to distribute quota
    const results = []
    const availableApiKeys = apiKeys?.filter(key => key.validation_status === 'valid') || []
    
    if (availableApiKeys.length === 0) {
      console.log('❌ No valid YouTube API keys available')
      return new Response(
        JSON.stringify({ 
          error: 'No valid YouTube API keys available. Please check API key validation.',
          suggestion: 'Go to Settings > API Keys and validate your YouTube API keys'
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // 4. Trigger monitoring for each channel using rotation of API keys
    for (let i = 0; i < channels.length; i++) {
      const channel = channels[i]
      const apiKey = availableApiKeys[i % availableApiKeys.length] // Rotate through available keys
      
      try {
        console.log(`🔍 Processing channel: ${channel.channel_name}`)
        
        // Call the existing YouTube monitor function
        const { data: monitorResult, error: monitorError } = await supabase.functions.invoke(
          'youtube-monitor', 
          {
            body: {
              customerId: channel.customer_id,
              channelId: channel.channel_id,
              forceRefresh: true,
              useApiKey: apiKey.api_key_id
            }
          }
        )

        if (monitorError) {
          console.log(`⚠️ Monitor error for ${channel.channel_name}: ${monitorError.message}`)
          results.push({
            channel: channel.channel_name,
            status: 'error',
            error: monitorError.message
          })
        } else {
          console.log(`✅ Successfully processed ${channel.channel_name}`)
          results.push({
            channel: channel.channel_name,
            status: 'success',
            data: monitorResult
          })
        }

        // Add delay between requests to respect rate limits
        if (i < channels.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000)) // 2 second delay
        }

      } catch (error) {
        console.log(`❌ Failed to process ${channel.channel_name}: ${error.message}`)
        results.push({
          channel: channel.channel_name,
          status: 'error',
          error: error.message
        })
      }
    }

    // 5. Update last checked timestamps
    await supabase
      .from('youtube_channels')
      .update({ last_checked_at: new Date().toISOString() })
      .eq('customer_id', '543ee13b-2aee-46c0-bfde-c3ec127f6af0')

    console.log('🎉 Manual YouTube monitoring completed')

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Manual YouTube monitoring completed',
        processed_channels: channels.length,
        results: results,
        summary: {
          successful: results.filter(r => r.status === 'success').length,
          failed: results.filter(r => r.status === 'error').length
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Manual YouTube monitoring failed:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Manual YouTube monitoring failed',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})