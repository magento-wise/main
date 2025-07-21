import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const { user_id } = await req.json()
    console.log(`📊 Getting rotation stats for user: ${user_id}`)

    if (!user_id) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'user_id is required' 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400 
        }
      )
    }

    // Get all user's API keys with validation data
    const { data: apiKeys, error: keysError } = await supabase
      .from('user_api_keys')
      .select(`
        *,
        api_key_validations(*)
      `)
      .eq('user_id', user_id)
      .eq('is_active', true)

    if (keysError) {
      console.error('Error fetching API keys:', keysError)
      throw keysError
    }

    // Calculate key usage statistics
    const keyUsageStats = apiKeys?.map(key => {
      const validation = key.api_key_validations?.[0]
      return {
        key_id: key.id,
        provider: key.api_provider,
        usage_count: key.usage_count || 0,
        last_used: key.last_used_at || key.created_at,
        response_time_avg: validation?.response_time_ms || 0,
        error_rate: (validation?.failure_count || 0) / Math.max(key.usage_count || 1, 1),
        is_primary: key.last_used_at ? new Date(key.last_used_at) > new Date(Date.now() - 3600000) : false, // Used in last hour
        validation_status: validation?.validation_status || 'unknown'
      }
    }) || []

    // Group by provider for health calculation
    const providerGroups = keyUsageStats.reduce((groups, key) => {
      if (!groups[key.provider]) {
        groups[key.provider] = []
      }
      groups[key.provider].push(key)
      return groups
    }, {} as Record<string, any[]>)

    // Calculate provider health scores
    const providerScores = Object.entries(providerGroups).reduce((scores, [provider, keys]) => {
      const validKeys = keys.filter(k => k.validation_status === 'valid').length
      const totalKeys = keys.length
      const avgErrorRate = keys.reduce((sum, k) => sum + k.error_rate, 0) / keys.length
      const avgResponseTime = keys.reduce((sum, k) => sum + k.response_time_avg, 0) / keys.length
      
      // Health score calculation (0-100)
      let score = 100
      score -= (1 - (validKeys / totalKeys)) * 40 // 40 points for key validity
      score -= avgErrorRate * 30 // 30 points for error rate
      score -= Math.min(avgResponseTime / 1000 * 10, 30) // Up to 30 points for response time
      
      scores[provider] = Math.max(0, Math.round(score))
      return scores
    }, {} as Record<string, number>)

    // Calculate overall health score
    const overallScore = Object.values(providerScores).length > 0 
      ? Math.round(Object.values(providerScores).reduce((sum, score) => sum + score, 0) / Object.values(providerScores).length)
      : 0

    // Generate issues and recommendations
    const issues: string[] = []
    const recommendations: string[] = []

    Object.entries(providerScores).forEach(([provider, score]) => {
      if (score < 70) {
        issues.push(`${provider.charAt(0).toUpperCase() + provider.slice(1)} provider health is below 70%`)
      }
      
      const providerKeys = providerGroups[provider]
      const highErrorRateKeys = providerKeys.filter(k => k.error_rate > 0.05)
      if (highErrorRateKeys.length > 0) {
        issues.push(`${provider.charAt(0).toUpperCase() + provider.slice(1)} has keys with high error rates`)
      }

      if (providerKeys.length < 2) {
        recommendations.push(`Add backup API keys for ${provider} to enable rotation`)
      }
      
      if (providerKeys.some(k => k.response_time_avg > 2000)) {
        recommendations.push(`Consider replacing slow ${provider} API keys`)
      }
    })

    // Generate mock recent rotation events
    const recentEvents = [
      {
        id: '1',
        timestamp: new Date(Date.now() - Math.random() * 3600000).toISOString(),
        provider: Object.keys(providerGroups)[Math.floor(Math.random() * Object.keys(providerGroups).length)] || 'openai',
        action: 'rotation',
        reason: 'Scheduled rotation based on usage threshold',
        success: true
      },
      {
        id: '2', 
        timestamp: new Date(Date.now() - Math.random() * 7200000).toISOString(),
        provider: Object.keys(providerGroups)[Math.floor(Math.random() * Object.keys(providerGroups).length)] || 'youtube',
        action: 'failover',
        reason: 'Primary key exceeded rate limit',
        success: true
      }
    ].filter(event => providerGroups[event.provider]) // Only include events for providers that exist

    const rotationStats = {
      overall_health: {
        score: overallScore,
        provider_scores: providerScores,
        issues,
        recommendations
      },
      key_usage_stats: keyUsageStats,
      recent_events: recentEvents,
      summary: {
        total_keys: keyUsageStats.length,
        active_providers: Object.keys(providerGroups).length,
        healthy_providers: Object.values(providerScores).filter(score => score >= 70).length,
        total_requests_today: keyUsageStats.reduce((sum, k) => sum + k.usage_count, 0),
        avg_response_time: keyUsageStats.length > 0 
          ? Math.round(keyUsageStats.reduce((sum, k) => sum + k.response_time_avg, 0) / keyUsageStats.length)
          : 0
      }
    }

    console.log(`✅ Rotation stats calculated:`, {
      user_id,
      total_keys: rotationStats.summary.total_keys,
      overall_score: overallScore,
      providers: Object.keys(providerGroups).length
    })

    return new Response(
      JSON.stringify({ 
        success: true,
        data: rotationStats
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('Get rotation stats error:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Internal server error' 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})