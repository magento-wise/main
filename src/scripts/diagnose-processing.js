// Diagnostic script for processing failures
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

const supabase = createClient(supabaseUrl, supabaseKey)

async function diagnoseProcessingIssues() {
  console.log('🔍 Diagnosing processing issues...\n')

  try {
    // 1. Check YouTube API keys status
    console.log('1. Checking YouTube API keys...')
    const { data: apiKeys, error: apiKeyError } = await supabase
      .from('youtube_api_keys')
      .select('*')
      .eq('is_active', true)

    if (apiKeyError) {
      console.error('❌ Error fetching API keys:', apiKeyError)
    } else {
      console.log(`✅ Found ${apiKeys?.length || 0} active API keys`)
      apiKeys?.forEach(key => {
        const quotaUsed = key.daily_quota_used || 0
        const quotaLimit = key.daily_quota_limit || 10000
        const usagePercent = (quotaUsed / quotaLimit) * 100
        console.log(`   - Key: ${key.api_key.substring(0, 10)}... | Usage: ${quotaUsed}/${quotaLimit} (${usagePercent.toFixed(1)}%)`)
      })
    }

    // 2. Check recent processing failures
    console.log('\n2. Checking recent processing failures...')
    const { data: failedJobs, error: failedError } = await supabase
      .from('processing_queue')
      .select('*')
      .eq('status', 'failed')
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(10)

    if (failedError) {
      console.error('❌ Error fetching failed jobs:', failedError)
    } else {
      console.log(`📊 Found ${failedJobs?.length || 0} failed jobs in the last 7 days`)
      failedJobs?.forEach(job => {
        console.log(`   - Job ${job.id}: ${job.processing_step} | Error: ${job.error_message}`)
      })
    }

    // 3. Check YouTube channels status
    console.log('\n3. Checking YouTube channels status...')
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('active_status', true)
      .eq('monitoring_enabled', true)

    if (channelsError) {
      console.error('❌ Error fetching channels:', channelsError)
    } else {
      console.log(`📺 Found ${channels?.length || 0} active channels`)
      channels?.forEach(channel => {
        const lastChecked = new Date(channel.last_checked_at)
        const hoursSinceCheck = (Date.now() - lastChecked.getTime()) / (1000 * 60 * 60)
        console.log(`   - ${channel.channel_name}: Last checked ${hoursSinceCheck.toFixed(1)} hours ago`)
      })
    }

    // 4. Check article processing status
    console.log('\n4. Checking article processing status...')
    const { data: articles, error: articlesError } = await supabase
      .from('articles')
      .select('*')
      .gte('created_at', new Date(Date.now() - 3 * 30 * 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(20)

    if (articlesError) {
      console.error('❌ Error fetching articles:', articlesError)
    } else {
      const statusCounts = articles?.reduce((acc, article) => {
        acc[article.status] = (acc[article.status] || 0) + 1
        return acc
      }, {}) || {}
      
      console.log('📄 Article status counts:')
      Object.entries(statusCounts).forEach(([status, count]) => {
        console.log(`   - ${status}: ${count}`)
      })
    }

    // 5. Check system configuration
    console.log('\n5. Checking system configuration...')
    const { data: config, error: configError } = await supabase
      .from('system_config')
      .select('*')
      .single()

    if (configError) {
      console.error('❌ Error fetching system config:', configError)
    } else {
      console.log('⚙️ System configuration:')
      console.log(`   - Auto monitoring: ${config?.enable_auto_monitoring ? 'Enabled' : 'Disabled'}`)
      console.log(`   - Monitoring interval: ${config?.monitoring_interval_hours || 6} hours`)
      console.log(`   - Last global check: ${config?.last_global_check || 'Never'}`)
    }

    // 6. Check OpenAI API status
    console.log('\n6. Checking OpenAI API keys...')
    const { data: openaiKeys, error: openaiError } = await supabase
      .from('user_api_keys')
      .select('*')
      .eq('api_provider', 'openai')
      .eq('is_active', true)

    if (openaiError) {
      console.error('❌ Error fetching OpenAI keys:', openaiError)
    } else {
      console.log(`🤖 Found ${openaiKeys?.length || 0} active OpenAI API keys`)
    }

    console.log('\n✅ Diagnosis complete!')
    
    // Provide recommendations
    console.log('\n📋 Recommendations:')
    console.log('1. Check if YouTube API quota is exceeded')
    console.log('2. Verify OpenAI API keys are valid and have sufficient credits')
    console.log('3. Review failed job logs for specific error messages')
    console.log('4. Ensure all required environment variables are set')
    console.log('5. Check Supabase connection and permissions')

  } catch (error) {
    console.error('❌ Diagnosis failed:', error)
  }
}

// Run the diagnosis
diagnoseProcessingIssues() 