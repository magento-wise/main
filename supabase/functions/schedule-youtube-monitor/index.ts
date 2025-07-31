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

    const { scheduled = false, trigger = 'manual' } = await req.json()

    console.log(`📅 YouTube Monitor Scheduler triggered`)
    console.log(`⚡ Trigger: ${trigger}`)
    console.log(`⏰ Scheduled: ${scheduled}`)

    // Get all active channels that need monitoring
    const { data: activeChannels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select(`
        id,
        channel_id,
        channel_name,
        customer_id,
        monitoring_status,
        last_checked_at,
        next_retry_at,
        retry_attempts,
        customers!inner(user_id, automation_status)
      `)
      .eq('active_status', true)
      .in('monitoring_status', ['active', 'error'])
      .neq('customers.automation_status', 'paused')

    if (channelsError) {
      throw new Error(`Failed to fetch channels: ${channelsError.message}`)
    }

    if (!activeChannels || activeChannels.length === 0) {
      console.log('ℹ️ No active channels found for monitoring')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No active channels found for monitoring',
          channelsProcessed: 0,
          results: []
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`🔍 Found ${activeChannels.length} channels for monitoring`)

    // Filter channels that are ready for monitoring (not in retry cooldown)
    const now = new Date()
    const readyChannels = activeChannels.filter(channel => {
      if (channel.next_retry_at) {
        const retryTime = new Date(channel.next_retry_at)
        return now >= retryTime
      }
      return true
    })

    console.log(`✅ ${readyChannels.length} channels ready for monitoring`)

    const monitoringResults = []

    // Process channels in batches to avoid overwhelming the system
    const batchSize = 5
    for (let i = 0; i < readyChannels.length; i += batchSize) {
      const batch = readyChannels.slice(i, i + batchSize)
      
      console.log(`📦 Processing batch ${Math.floor(i / batchSize) + 1} (${batch.length} channels)`)

      // Process each channel in the current batch
      const batchPromises = batch.map(async (channel) => {
        try {
          // Call the youtube-monitor function for this specific channel
          const monitorResponse = await supabase.functions.invoke('youtube-monitor', {
            body: {
              channelId: channel.channel_id,
              customerId: channel.customer_id,
              userId: channel.customers.user_id,
              scheduledRun: scheduled,
              trigger: `${trigger}_batch`
            }
          })

          if (monitorResponse.error) {
            console.error(`❌ Failed to monitor channel ${channel.channel_name}:`, monitorResponse.error)
            return {
              channelId: channel.channel_id,
              channelName: channel.channel_name,
              success: false,
              error: monitorResponse.error.message || 'Unknown error'
            }
          }

          console.log(`✅ Successfully monitored channel: ${channel.channel_name}`)
          return {
            channelId: channel.channel_id,
            channelName: channel.channel_name,
            success: true,
            data: monitorResponse.data
          }

        } catch (error) {
          console.error(`❌ Error monitoring channel ${channel.channel_name}:`, error)
          return {
            channelId: channel.channel_id,
            channelName: channel.channel_name,
            success: false,
            error: error.message
          }
        }
      })

      // Wait for current batch to complete
      const batchResults = await Promise.all(batchPromises)
      monitoringResults.push(...batchResults)

      // Add delay between batches to avoid rate limiting
      if (i + batchSize < readyChannels.length) {
        console.log('⏳ Waiting 2 seconds before next batch...')
        await new Promise(resolve => setTimeout(resolve, 2000))
      }
    }

    // Calculate summary statistics
    const successCount = monitoringResults.filter(r => r.success).length
    const errorCount = monitoringResults.filter(r => !r.success).length

    console.log(`📊 Monitoring completed: ${successCount} success, ${errorCount} errors`)

    // Update system health check
    await supabase.rpc('update_system_health_check')

    return new Response(
      JSON.stringify({
        success: true,
        message: `Processed ${activeChannels.length} channels (${readyChannels.length} ready)`,
        trigger,
        scheduled,
        totalChannels: activeChannels.length,
        readyChannels: readyChannels.length,
        channelsProcessed: monitoringResults.length,
        successCount,
        errorCount,
        results: monitoringResults,
        completedAt: new Date().toISOString()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ YouTube monitor scheduler error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: 'Failed to schedule YouTube monitoring'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})