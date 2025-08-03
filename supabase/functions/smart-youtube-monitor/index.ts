import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface SmartMonitoringConfig {
  enabled: boolean;
  max_daily_api_calls: number;
  priority_threshold_high: number;
  priority_threshold_medium: number;
  priority_threshold_low: number;
  adaptive_scheduling_enabled: boolean;
  learning_enabled: boolean;
  max_consecutive_empty_checks: number;
}

interface ChannelPriority {
  id: string;
  channel_id: string;
  channel_name: string;
  customer_id: string;
  priority: number;
  next_check: string;
  activity_score: number;
  consecutive_empty_checks: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('🧠 Smart YouTube Monitor started')
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing required environment variables')
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    console.log('✅ Supabase client created')

    // Get smart monitoring configuration
    const { data: config, error: configError } = await supabase
      .from('smart_monitoring_config')
      .select('*')
      .single()

    if (configError || !config) {
      console.error('❌ Failed to get smart monitoring config:', configError)
      throw new Error('Smart monitoring configuration not found')
    }

    const smartConfig: SmartMonitoringConfig = config
    console.log('📊 Smart config loaded:', smartConfig)

    if (!smartConfig.enabled) {
      console.log('⚠️ Smart monitoring is disabled')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Smart monitoring is disabled',
          skipped: true
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get channels that need monitoring (prioritized by smart scheduling)
    const { data: channelsToCheck, error: channelsError } = await supabase
      .rpc('get_channels_for_smart_monitoring', {
        p_max_channels: 10, // Limit to prevent quota exhaustion
        p_max_priority: smartConfig.priority_threshold_high
      })

    if (channelsError) {
      console.error('❌ Failed to get channels for monitoring:', channelsError)
      throw new Error(`Failed to get channels: ${channelsError.message}`)
    }

    if (!channelsToCheck || channelsToCheck.length === 0) {
      console.log('ℹ️ No channels need monitoring at this time')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No channels need monitoring',
          channels_checked: 0
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`🎯 Found ${channelsToCheck.length} channels to monitor`)

    // Track monitoring results
    let totalVideosFound = 0
    let totalNewVideos = 0
    let totalApiCalls = 0
    const monitoringResults = []

    // Monitor each channel with smart prioritization
    for (const channel of channelsToCheck) {
      try {
        console.log(`🔍 Monitoring channel: ${channel.channel_name} (Priority: ${channel.priority})`)
        
        // Call the existing YouTube monitor function for this channel
        const { data: monitorResult, error: monitorError } = await supabase.functions.invoke('youtube-monitor', {
          body: {
            channelId: channel.channel_id,
            customerId: channel.customer_id,
            scheduledRun: true,
            trigger: 'smart_monitor',
            smartMonitoring: true
          }
        })

        if (monitorError) {
          console.error(`❌ Error monitoring channel ${channel.channel_name}:`, monitorError)
          continue
        }

        // Update channel activity score and next check time
        const videosFound = monitorResult?.videos_found || 0
        const newVideos = monitorResult?.new_videos || 0
        
        // Update activity score using the database function
        const { data: activityUpdate, error: activityError } = await supabase
          .rpc('update_channel_activity_score', {
            p_channel_id: channel.id,
            p_videos_found: videosFound,
            p_new_videos: newVideos
          })

        if (activityError) {
          console.error(`❌ Error updating activity score for ${channel.channel_name}:`, activityError)
        }

        // Calculate next smart check time
        const { data: nextCheck, error: nextCheckError } = await supabase
          .rpc('calculate_next_smart_check', {
            p_channel_id: channel.id
          })

        if (!nextCheckError && nextCheck) {
          // Update channel with next check time
          await supabase
            .from('youtube_channels')
            .update({
              next_smart_check: nextCheck,
              monitoring_priority: channel.priority,
              updated_at: new Date().toISOString()
            })
            .eq('id', channel.id)
        }

        // Log activity
        await supabase
          .from('channel_activity_log')
          .insert({
            channel_id: channel.id,
            videos_found: videosFound,
            new_videos: newVideos,
            api_calls_used: 1,
            quota_remaining: monitorResult?.quota_remaining || 0,
            activity_score_change: activityUpdate || 0
          })

        totalVideosFound += videosFound
        totalNewVideos += newVideos
        totalApiCalls += 1

        monitoringResults.push({
          channel_id: channel.channel_id,
          channel_name: channel.channel_name,
          videos_found: videosFound,
          new_videos: newVideos,
          priority: channel.priority,
          activity_score: activityUpdate || channel.activity_score
        })

        console.log(`✅ Channel ${channel.channel_name}: ${newVideos} new videos found`)

        // Add delay between API calls to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 1000))

      } catch (error) {
        console.error(`❌ Error processing channel ${channel.channel_name}:`, error)
      }
    }

    // Update system monitoring status
    await supabase
      .from('system_config')
      .upsert({
        id: 1,
        last_global_check: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })

    console.log(`🎉 Smart monitoring completed: ${totalNewVideos} new videos found across ${monitoringResults.length} channels`)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Smart monitoring completed successfully',
        summary: {
          channels_checked: monitoringResults.length,
          total_videos_found: totalVideosFound,
          total_new_videos: totalNewVideos,
          total_api_calls: totalApiCalls,
          average_priority: monitoringResults.reduce((sum, r) => sum + r.priority, 0) / monitoringResults.length
        },
        results: monitoringResults
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Smart YouTube Monitor error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}) 