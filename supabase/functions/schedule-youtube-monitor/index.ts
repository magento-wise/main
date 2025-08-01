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
    console.log('Function started')
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    console.log('Supabase URL:', supabaseUrl)
    console.log('Service key exists:', !!supabaseServiceKey)
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const { scheduled = false, trigger = 'manual' } = await req.json()
    console.log('Request body parsed:', { scheduled, trigger })

    console.log(`YouTube Monitor Scheduler triggered`)
    console.log(`Trigger: ${trigger}`)
    console.log(`Scheduled: ${scheduled}`)

    // Get all active channels that need monitoring
    console.log('About to query youtube_channels table')
    const { data: activeChannels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select(`
        id,
        channel_id,
        channel_name,
        customer_id,
        active_status,
        created_at,
        updated_at,
        next_retry_at
      `)
      .eq('active_status', true)

    console.log('Query completed. Data:', activeChannels)
    console.log('Query error:', channelsError)

    if (channelsError) {
      throw new Error(`Failed to fetch channels: ${channelsError.message}`)
    }

    if (!activeChannels || activeChannels.length === 0) {
      console.log('No active channels found for monitoring')
      console.log('This could mean:')
      console.log('1. No channels have been added to the system')
      console.log('2. All channels are inactive')
      console.log('3. No customers exist in the system')
      
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No active channels found for monitoring',
          details: 'No channels have been added to the system yet. Users need to add YouTube channels via the /channels page.',
          channelsProcessed: 0,
          results: [],
          recommendations: [
            'Add YouTube channels via the /channels page',
            'Ensure channels have active_status = true',
            'Check that customers exist in the system'
          ]
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Found ${activeChannels.length} channels for monitoring`)

    // Filter channels that are ready for monitoring (not in retry cooldown)
    const now = new Date()
    const readyChannels = activeChannels.filter(channel => {
      if (channel.next_retry_at) {
        const retryTime = new Date(channel.next_retry_at)
        return now >= retryTime
      }
      return true
    })

    console.log(`${readyChannels.length} channels ready for monitoring`)

    // Process only first 5 channels to avoid timeout
    const channelsToProcess = readyChannels.slice(0, 5)
    console.log(`Processing ${channelsToProcess.length} channels to avoid timeout`)

    const monitoringResults = []

    // Process channels one by one to avoid overwhelming the system
    for (const channel of channelsToProcess) {
      try {
        console.log(`Processing channel: ${channel.channel_name}`)
        
        // Get customer data to get user_id
        const { data: customer, error: customerError } = await supabase
          .from('customers')
          .select('user_id, email, automation_status')
          .eq('id', channel.customer_id)
          .single()

        if (customerError || !customer) {
          console.error(`Failed to fetch customer data for channel ${channel.channel_name}:`, customerError)
          monitoringResults.push({
            channelId: channel.channel_id,
            channelName: channel.channel_name,
            success: false,
            error: 'Failed to fetch customer data'
          })
          continue
        }

        // Trigger YouTube monitoring for this specific customer
        console.log(`🚀 Triggering YouTube monitoring for customer: ${customer.email}`)
        const { data: monitorResult, error: monitorError } = await supabase.functions.invoke('youtube-monitor', {
          body: { 
            scheduled: true, 
            trigger: 'cron',
            userId: customer.user_id,
            userEmail: customer.email,
            timestamp: now.toISOString()
          }
        })

        if (monitorError) {
          console.error(`❌ Failed to trigger monitoring for ${customer.email}:`, monitorError)
          monitoringResults.push({
            channelId: channel.channel_id,
            channelName: channel.channel_name,
            success: false,
            error: monitorError.message || 'Unknown error'
          })
          continue
        }

        // Skip if automation is paused
        if (customer.automation_status === 'paused') {
          console.log(`Skipping channel ${channel.channel_name} - automation paused`)
          monitoringResults.push({
            channelId: channel.channel_id,
            channelName: channel.channel_name,
            success: true,
            skipped: true,
            reason: 'Automation paused'
          })
          continue
        }

        // Call the youtube-monitor function for this specific channel
        console.log(`Calling youtube-monitor for ${channel.channel_name}`)
        
        // Skip youtube-monitor call for now to test
        console.log(`Skipping youtube-monitor call for ${channel.channel_name} to test`)
        monitoringResults.push({
          channelId: channel.channel_id,
          channelName: channel.channel_name,
          success: true,
          skipped: true,
          reason: 'youtube-monitor call skipped for testing'
        })
        
        /*
        const monitorResponse = await supabase.functions.invoke('youtube-monitor', {
          body: {
            channelId: channel.channel_id,
            customerId: channel.customer_id,
            userId: customer.user_id,
            scheduledRun: scheduled,
            trigger: `${trigger}_batch`
          }
        })

        if (monitorResponse.error) {
          console.error(`Failed to monitor channel ${channel.channel_name}:`, monitorResponse.error)
          monitoringResults.push({
            channelId: channel.channel_id,
            channelName: channel.channel_name,
            success: false,
            error: monitorResponse.error.message || 'Unknown error'
          })
        } else {
          console.log(`Successfully monitored channel: ${channel.channel_name}`)
          monitoringResults.push({
            channelId: channel.channel_id,
            channelName: channel.channel_name,
            success: true,
            data: monitorResponse.data
          })
        }
        */

      } catch (error) {
        console.error(`Error monitoring channel ${channel.channel_name}:`, error)
        monitoringResults.push({
          channelId: channel.channel_id,
          channelName: channel.channel_name,
          success: false,
          error: error.message
        })
      }
    }

      // Calculate summary statistics
      const successCount = monitoringResults.filter(r => r.success).length
      const errorCount = monitoringResults.filter(r => !r.success).length

      console.log(`Monitoring completed: ${successCount} success, ${errorCount} errors`)

      return new Response(
        JSON.stringify({
          success: true,
          message: `Processed ${channelsToProcess.length} of ${readyChannels.length} ready channels`,
          trigger,
          scheduled,
          totalChannels: activeChannels.length,
          readyChannels: readyChannels.length,
          channelsProcessed: channelsToProcess.length,
          successCount,
          errorCount,
          results: monitoringResults,
          note: `Processed only first ${channelsToProcess.length} channels to avoid timeout`,
          completedAt: new Date().toISOString()
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )

    } catch (error) {
      console.error('Function error:', error)
      return new Response(
        JSON.stringify({
          success: false,
          error: error.message,
          details: 'Function failed'
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500 
        }
      )
    }
  })