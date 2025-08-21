import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    console.log('🔍 Scan Analytics: Starting daily scan analytics collection...')

    // Get request body
    const { daily_analytics, trigger } = await req.json()

    if (!daily_analytics) {
      throw new Error('Missing daily_analytics parameter')
    }

    const startTime = new Date()
    const analytics = {
      timestamp: startTime.toISOString(),
      trigger: trigger || 'manual',
      metrics: {} as any,
      summary: {} as any
    }

    // 1. Collect scan operation metrics
    console.log('📊 Collecting scan operation metrics...')
    const { data: scanJobs, error: scanError } = await supabase
      .from('cron_job_run_details')
      .select('*')
      .or('jobname.like.%scan%,jobname.like.%scanner%')
      .gte('start_time', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

    if (scanError) {
      console.error('❌ Error fetching scan data:', scanError)
    } else {
      analytics.metrics.scan_operations = {
        total_runs: scanJobs?.length || 0,
        successful_runs: scanJobs?.filter(job => job.status === 'success')?.length || 0,
        failed_runs: scanJobs?.filter(job => job.status === 'failed')?.length || 0,
        avg_duration_ms: scanJobs?.reduce((sum, job) => sum + (job.duration_ms || 0), 0) / (scanJobs?.length || 1)
      }
    }

    // 2. Collect YouTube channel scan metrics
    console.log('📺 Collecting YouTube channel scan metrics...')
    const { data: channelData, error: channelError } = await supabase
      .from('youtube_channels')
      .select('*')
      .gte('last_scan', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

    if (channelError) {
      console.error('❌ Error fetching channel data:', channelError)
    } else {
      const activeChannels = channelData?.filter(channel => channel.active) || []
      const channelsWithNewVideos = channelData?.filter(channel => channel.videos_found_today > 0) || []
      
      analytics.metrics.channel_scans = {
        total_channels_scanned: channelData?.length || 0,
        active_channels: activeChannels.length,
        channels_with_new_videos: channelsWithNewVideos.length,
        total_new_videos_found: channelData?.reduce((sum, channel) => sum + (channel.videos_found_today || 0), 0) || 0,
        avg_videos_per_channel: channelData?.length ? channelData.reduce((sum, channel) => sum + (channel.videos_found_today || 0), 0) / channelData.length : 0
      }
    }

    // 3. Collect video processing metrics
    console.log('🎥 Collecting video processing metrics...')
    const { data: videoData, error: videoError } = await supabase
      .from('youtube_videos')
      .select('*')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

    if (videoError) {
      console.error('❌ Error fetching video data:', videoError)
    } else {
      const processedVideos = videoData?.filter(video => video.status === 'processed') || []
      const failedVideos = videoData?.filter(video => video.status === 'failed') || []
      const pendingVideos = videoData?.filter(video => video.status === 'pending') || []

      analytics.metrics.video_processing = {
        total_videos_found: videoData?.length || 0,
        processed_videos: processedVideos.length,
        failed_videos: failedVideos.length,
        pending_videos: pendingVideos.length,
        success_rate: videoData?.length ? (processedVideos.length / videoData.length) * 100 : 0
      }
    }

    // 4. Collect API usage metrics for scans
    console.log('🔑 Collecting API usage metrics for scans...')
    const { data: apiUsageData, error: apiUsageError } = await supabase
      .from('api_usage_logs')
      .select('*')
      .like('operation', '%scan%')
      .gte('timestamp', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

    if (apiUsageError) {
      console.error('❌ Error fetching API usage data:', apiUsageError)
    } else {
      const successfulApiCalls = apiUsageData?.filter(log => log.success) || []
      const failedApiCalls = apiUsageData?.filter(log => !log.success) || []
      
      analytics.metrics.api_usage = {
        total_api_calls: apiUsageData?.length || 0,
        successful_calls: successfulApiCalls.length,
        failed_calls: failedApiCalls.length,
        total_quota_used: apiUsageData?.reduce((sum, log) => sum + (log.quota_used || 0), 0) || 0,
        avg_response_time_ms: apiUsageData?.reduce((sum, log) => sum + (log.response_time_ms || 0), 0) / (apiUsageData?.length || 1)
      }
    }

    // 5. Collect lightweight scanner performance metrics
    console.log('⚡ Collecting lightweight scanner performance metrics...')
    const { data: lightweightJobs, error: lightweightError } = await supabase
      .from('cron_job_run_details')
      .select('*')
      .like('jobname', '%lightweight%')
      .gte('start_time', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

    if (lightweightError) {
      console.error('❌ Error fetching lightweight scanner data:', lightweightError)
    } else {
      analytics.metrics.lightweight_scanner = {
        total_runs: lightweightJobs?.length || 0,
        successful_runs: lightweightJobs?.filter(job => job.status === 'success')?.length || 0,
        failed_runs: lightweightJobs?.filter(job => job.status === 'failed')?.length || 0,
        avg_duration_ms: lightweightJobs?.reduce((sum, job) => sum + (job.duration_ms || 0), 0) / (lightweightJobs?.length || 1),
        efficiency_score: lightweightJobs?.length ? 
          (lightweightJobs.filter(job => job.status === 'success').length / lightweightJobs.length) * 100 : 0
      }
    }

    // 6. Generate summary
    analytics.summary = {
      overall_health: 'good',
      critical_issues: 0,
      recommendations: [] as string[]
    }

    // Check for critical issues
    if (analytics.metrics.scan_operations?.failed_runs > analytics.metrics.scan_operations?.successful_runs * 0.2) {
      analytics.summary.overall_health = 'warning'
      analytics.summary.critical_issues++
      analytics.summary.recommendations.push('High failure rate in scan operations - check API quotas and connectivity')
    }

    if (analytics.metrics.video_processing?.success_rate < 85) {
      analytics.summary.overall_health = 'warning'
      analytics.summary.critical_issues++
      analytics.summary.recommendations.push('Video processing success rate below 85% - investigate processing failures')
    }

    if (analytics.metrics.api_usage?.failed_calls > analytics.metrics.api_usage?.successful_calls * 0.1) {
      analytics.summary.overall_health = 'warning'
      analytics.summary.critical_issues++
      analytics.summary.recommendations.push('High API failure rate - check API key health and quotas')
    }

    if (analytics.metrics.lightweight_scanner?.efficiency_score < 90) {
      analytics.summary.overall_health = 'warning'
      analytics.summary.critical_issues++
      analytics.summary.recommendations.push('Lightweight scanner efficiency below 90% - optimize scanning logic')
    }

    // 7. Store analytics in database
    console.log('💾 Storing scan analytics data...')
    const { error: storeError } = await supabase
      .from('system_analytics')
      .insert({
        analytics_type: 'scan_daily',
        data: analytics,
        created_at: new Date().toISOString()
      })

    if (storeError) {
      console.error('❌ Error storing scan analytics:', storeError)
    }

    const endTime = new Date()
    const duration = endTime.getTime() - startTime.getTime()

    console.log(`✅ Scan Analytics: Completed in ${duration}ms`)
    console.log('📊 Scan Analytics Summary:', analytics.summary)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Daily scan analytics collected successfully',
        analytics: analytics,
        duration_ms: duration
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('❌ Scan Analytics Error:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
