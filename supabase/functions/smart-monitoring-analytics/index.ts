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

    console.log('🔍 Smart Monitoring Analytics: Starting daily analytics collection...')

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

    // 1. Collect YouTube monitoring metrics
    console.log('📊 Collecting YouTube monitoring metrics...')
    const { data: youtubeJobs, error: youtubeError } = await supabase
      .from('cron_job_run_details')
      .select('*')
      .like('jobname', '%youtube%')
      .gte('start_time', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

    if (youtubeError) {
      console.error('❌ Error fetching YouTube monitoring data:', youtubeError)
    } else {
      analytics.metrics.youtube_monitoring = {
        total_runs: youtubeJobs?.length || 0,
        successful_runs: youtubeJobs?.filter(job => job.status === 'success')?.length || 0,
        failed_runs: youtubeJobs?.filter(job => job.status === 'failed')?.length || 0,
        avg_duration_ms: youtubeJobs?.reduce((sum, job) => sum + (job.duration_ms || 0), 0) / (youtubeJobs?.length || 1)
      }
    }

    // 2. Collect API quota usage metrics
    console.log('🔑 Collecting API quota usage metrics...')
    const { data: quotaData, error: quotaError } = await supabase
      .from('youtube_api_keys')
      .select('*')
      .not('last_quota_check', 'is', null)

    if (quotaError) {
      console.error('❌ Error fetching quota data:', quotaError)
    } else {
      const activeKeys = quotaData?.filter(key => key.active) || []
      const exhaustedKeys = quotaData?.filter(key => key.quota_exceeded) || []
      
      analytics.metrics.api_quotas = {
        total_keys: quotaData?.length || 0,
        active_keys: activeKeys.length,
        exhausted_keys: exhaustedKeys.length,
        avg_quota_remaining: activeKeys.reduce((sum, key) => sum + (key.quota_remaining || 0), 0) / (activeKeys.length || 1)
      }
    }

    // 3. Collect article processing metrics
    console.log('📝 Collecting article processing metrics...')
    const { data: articleData, error: articleError } = await supabase
      .from('articles')
      .select('*')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

    if (articleError) {
      console.error('❌ Error fetching article data:', articleError)
    } else {
      const processedArticles = articleData?.filter(article => article.status === 'published') || []
      const failedArticles = articleData?.filter(article => article.status === 'failed') || []
      const pendingArticles = articleData?.filter(article => article.status === 'pending') || []

      analytics.metrics.article_processing = {
        total_articles: articleData?.length || 0,
        processed_articles: processedArticles.length,
        failed_articles: failedArticles.length,
        pending_articles: pendingArticles.length,
        success_rate: articleData?.length ? (processedArticles.length / articleData.length) * 100 : 0
      }
    }

    // 4. Collect system health metrics
    console.log('🏥 Collecting system health metrics...')
    const { data: systemData, error: systemError } = await supabase
      .from('system_config')
      .select('*')
      .single()

    if (systemError) {
      console.error('❌ Error fetching system config:', systemError)
    } else {
      analytics.metrics.system_health = {
        last_global_check: systemData?.last_global_check,
        system_status: systemData?.system_status || 'unknown',
        total_channels_monitored: systemData?.total_channels_monitored || 0,
        total_api_keys: systemData?.total_api_keys || 0
      }
    }

    // 5. Generate summary
    analytics.summary = {
      overall_health: 'good',
      critical_issues: 0,
      recommendations: [] as string[]
    }

    // Check for critical issues
    if (analytics.metrics.api_quotas?.exhausted_keys > analytics.metrics.api_quotas?.active_keys * 0.5) {
      analytics.summary.overall_health = 'warning'
      analytics.summary.critical_issues++
      analytics.summary.recommendations.push('More than 50% of API keys are exhausted - consider adding new keys')
    }

    if (analytics.metrics.youtube_monitoring?.failed_runs > analytics.metrics.youtube_monitoring?.successful_runs * 0.3) {
      analytics.summary.overall_health = 'warning'
      analytics.summary.critical_issues++
      analytics.summary.recommendations.push('High failure rate in YouTube monitoring - check API quotas and connectivity')
    }

    if (analytics.metrics.article_processing?.success_rate < 80) {
      analytics.summary.overall_health = 'warning'
      analytics.summary.critical_issues++
      analytics.summary.recommendations.push('Article processing success rate below 80% - investigate failures')
    }

    // 6. Store analytics in database
    console.log('💾 Storing analytics data...')
    const { error: storeError } = await supabase
      .from('system_analytics')
      .insert({
        analytics_type: 'smart_monitoring_daily',
        data: analytics,
        created_at: new Date().toISOString()
      })

    if (storeError) {
      console.error('❌ Error storing analytics:', storeError)
    }

    const endTime = new Date()
    const duration = endTime.getTime() - startTime.getTime()

    console.log(`✅ Smart Monitoring Analytics: Completed in ${duration}ms`)
    console.log('📊 Analytics Summary:', analytics.summary)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Daily analytics collected successfully',
        analytics: analytics,
        duration_ms: duration
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('❌ Smart Monitoring Analytics Error:', error)
    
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
