import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ScanDueChannel {
  id: string;
  channel_id: string;
  channel_name: string;
  user_id: string;
  customer_id: string;
  next_scan_at: string;
  scan_frequency_minutes: number;
  is_scanning: boolean;
  last_checked_at: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🕒 Cron YouTube Scan Job Started')
    
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get current timestamp
    const now = new Date()
    console.log(`⏰ Current time: ${now.toISOString()}`)

    // Find channels that are due for scanning
    const { data: dueChannels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select(`
        id,
        channel_id,
        channel_name,
        user_id,
        customer_id,
        next_scan_at,
        scan_frequency_minutes,
        is_scanning,
        last_checked_at
      `)
      .eq('active_status', true)
      .eq('is_scanning', false)
      .lte('next_scan_at', now.toISOString())
      .order('next_scan_at', { ascending: true })

    if (channelsError) {
      console.error('❌ Error fetching due channels:', channelsError)
      throw new Error('Failed to fetch channels due for scanning')
    }

    console.log(`📊 Found ${dueChannels?.length || 0} channels due for scanning`)

    if (!dueChannels || dueChannels.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No channels due for scanning',
          scannedChannels: 0,
          timestamp: now.toISOString()
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )
    }

    let successfullyScanned = 0
    let failedScans = 0

    // Process each due channel
    for (const channel of dueChannels) {
      try {
        console.log(`🔍 Processing channel: ${channel.channel_name} (${channel.channel_id})`)

        // Mark channel as scanning to prevent overlapping scans
        const { error: updateError } = await supabase
          .from('youtube_channels')
          .update({ 
            is_scanning: true,
            scan_started_at: now.toISOString()
          })
          .eq('id', channel.id)

        if (updateError) {
          console.error(`❌ Failed to mark channel ${channel.channel_name} as scanning:`, updateError)
          continue
        }

        // Trigger the actual YouTube scan
        const { data: scanResult, error: scanError } = await supabase.functions.invoke('youtube-monitor', {
          body: {
            channelId: channel.channel_id,
            customerId: channel.customer_id,
            userId: channel.user_id,
            scheduledRun: true,
            trigger: 'cron',
            manual: false,
            forceLatest: false
          }
        })

        if (scanError) {
          console.error(`❌ Scan failed for channel ${channel.channel_name}:`, scanError)
          
          // Update channel with error status
          await supabase
            .from('youtube_channels')
            .update({
              is_scanning: false,
              last_monitoring_error: scanError.message,
              retry_attempts: (channel.retry_attempts || 0) + 1,
              next_retry_at: new Date(Date.now() + 15 * 60 * 1000).toISOString() // Retry in 15 minutes
            })
            .eq('id', channel.id)

          failedScans++
          continue
        }

        // Calculate next scan time based on frequency
        const nextScanAt = new Date(Date.now() + (channel.scan_frequency_minutes * 60 * 1000))

        // Update channel with successful scan results
        const { error: finalUpdateError } = await supabase
          .from('youtube_channels')
          .update({
            is_scanning: false,
            last_checked_at: now.toISOString(),
            next_scan_at: nextScanAt.toISOString(),
            last_monitoring_error: null,
            retry_attempts: 0,
            next_retry_at: null,
            scan_completed_at: now.toISOString()
          })
          .eq('id', channel.id)

        if (finalUpdateError) {
          console.error(`❌ Failed to update channel ${channel.channel_name} after scan:`, finalUpdateError)
          failedScans++
        } else {
          console.log(`✅ Successfully scanned channel: ${channel.channel_name}`)
          console.log(`📅 Next scan scheduled for: ${nextScanAt.toISOString()}`)
          successfullyScanned++
        }

        // Add delay between scans to prevent overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 2000)) // 2 second delay

      } catch (error) {
        console.error(`❌ Error processing channel ${channel.channel_name}:`, error)
        
        // Mark channel as not scanning and set error
        await supabase
          .from('youtube_channels')
          .update({
            is_scanning: false,
            last_monitoring_error: error.message,
            retry_attempts: (channel.retry_attempts || 0) + 1,
            next_retry_at: new Date(Date.now() + 15 * 60 * 1000).toISOString()
          })
          .eq('id', channel.id)

        failedScans++
      }
    }

    console.log(`🎉 Cron scan job completed: ${successfullyScanned} successful, ${failedScans} failed`)

    return new Response(
      JSON.stringify({
        success: true,
        message: `Cron scan job completed successfully`,
        scannedChannels: successfullyScanned,
        failedScans,
        totalDueChannels: dueChannels.length,
        timestamp: now.toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('❌ Cron YouTube Scan Job Error:', error)

    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Internal server error',
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
}) 