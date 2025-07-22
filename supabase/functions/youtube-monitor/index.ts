import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const { channelId, customerId, userId, scheduledRun = false, trigger = 'manual' } = await req.json()

    console.log(`🎥 YouTube Monitor triggered for channel: ${channelId}`)
    console.log(`👤 User: ${userId}, Customer: ${customerId}`)
    console.log(`⚡ Trigger: ${trigger}, Scheduled: ${scheduledRun}`)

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

    if (!channel.is_active) {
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

    // Get an available YouTube API key from rotation
    const { data: availableKeys, error: keysError } = await supabase
      .from('rotation_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .eq('is_active', true)
      .lt('daily_usage', 8000) // Below 80% of typical 10K quota
      .lt('error_count', 10)
      .order('daily_usage', { ascending: true })
      .limit(1)

    if (keysError || !availableKeys?.length) {
      console.error('❌ No available YouTube API keys for monitoring')
      
      // Update channel with monitoring failure
      await supabase.rpc('handle_monitoring_failure', {
        p_channel_id: channelId,
        p_customer_id: customerId,
        p_error_message: 'No available YouTube API keys'
      })

      throw new Error('No available YouTube API keys for monitoring')
    }

    const apiKey = availableKeys[0]
    console.log(`🔑 Using API key: ${apiKey.api_key.substring(0, 10)}...`)

    // Update API key usage
    await supabase
      .from(apiKey.source_type === 'user' ? 'user_api_keys' : 
            apiKey.source_type === 'external' ? 'external_api_keys' : 'youtube_api_keys')
      .update({
        daily_usage: (apiKey.daily_usage || 0) + 10, // Estimate quota usage
        last_used_at: new Date().toISOString()
      })
      .eq('id', apiKey.id)

    // Simulate YouTube API call (in real implementation, this would call YouTube Data API)
    const mockVideoCheck = {
      newVideos: Math.floor(Math.random() * 3), // 0-2 new videos
      totalVideos: Math.floor(Math.random() * 100) + 50,
      lastVideoDate: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000).toISOString()
    }

    console.log(`📹 Mock monitoring result:`, mockVideoCheck)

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

    // If new videos found, could trigger article generation here
    if (mockVideoCheck.newVideos > 0) {
      console.log(`🆕 Found ${mockVideoCheck.newVideos} new videos for processing`)
      
      // In real implementation, would process new videos for article generation
      // For now, just log the event
      await supabase.from('audit_log').insert({
        action: 'youtube_new_videos_detected',
        table_name: 'youtube_channels',
        record_id: channel.id,
        new_values: {
          channel_id: channelId,
          new_videos_count: mockVideoCheck.newVideos,
          trigger: trigger,
          api_key_used: apiKey.id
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
        apiKeyUsed: apiKey.api_key.substring(0, 10) + '...',
        monitoringResult: mockVideoCheck,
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