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

    // NOTE: This is a MOCK monitoring function - no actual YouTube API keys needed
    // The function simulates video checking without making real API calls
    console.log(`🔍 Performing mock YouTube monitoring for channel: ${channel.channel_name}`)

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
          mock_mode: true // Indicate this was a mock operation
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
        mockMode: true, // Indicate this was a mock operation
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