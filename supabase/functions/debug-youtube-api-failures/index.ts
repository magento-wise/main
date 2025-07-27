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

    console.log('🔍 Starting YouTube API failures debug...')

    // בדיקת פרטי המפתחות הכושלים
    const { data: failedKeys, error: keysError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .eq('status', 'failed')
      .order('updated_at', { ascending: false })

    if (keysError) {
      throw new Error(`Failed to fetch keys: ${keysError.message}`)
    }

    console.log(`📊 Found ${failedKeys?.length || 0} failed YouTube keys`)

    // בדיקת המפתח הראשון כדוגמה
    let testResults: any = {}
    if (failedKeys && failedKeys.length > 0) {
      const testKey = failedKeys[0]
      console.log(`🧪 Testing key: ${testKey.id.substring(0, 8)}...`)
      
      try {
        // בדיקה פשוטה של YouTube API עם endpoint תקין
        const testUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet&chart=mostPopular&maxResults=1&key=${testKey.api_key}`
        
        const testResponse = await fetch(testUrl)
        const testResult = await testResponse.json()
        
        testResults = {
          keyId: testKey.id.substring(0, 8),
          httpStatus: testResponse.status,
          success: testResponse.ok,
          response: testResult,
          quotaUsed: testKey.daily_quota_used,
          quotaLimit: testKey.daily_quota_limit
        }

        console.log(`📋 Test result for key ${testKey.id.substring(0, 8)}: Status ${testResponse.status}`)
        
        if (!testResponse.ok) {
          console.log(`❌ Error response: ${JSON.stringify(testResult)}`)
        }
        
      } catch (error) {
        console.error(`❌ Error testing key: ${error.message}`)
        testResults = {
          keyId: testKey.id.substring(0, 8),
          error: error.message
        }
      }
    }

    // בדיקת לוגי הסיבוב האחרונים
    const { data: rotationLogs, error: logsError } = await supabase
      .from('api_key_rotation_log')
      .select('*')
      .order('rotation_triggered_at', { ascending: false })
      .limit(10)

    console.log(`📜 Found ${rotationLogs?.length || 0} recent rotation logs`)

    // סיכום הממצאים
    const analysis = {
      totalFailedKeys: failedKeys?.length || 0,
      keysWithZeroUsage: failedKeys?.filter(k => k.daily_quota_used === 0).length || 0,
      keysWithLowUsage: failedKeys?.filter(k => k.daily_quota_used < 1000).length || 0,
      avgQuotaUsed: failedKeys?.reduce((sum, k) => sum + k.daily_quota_used, 0) / (failedKeys?.length || 1),
      lastFailureTime: failedKeys?.[0]?.updated_at,
      testResults,
      recentRotations: rotationLogs?.length || 0
    }

    console.log(`📊 Analysis complete: ${JSON.stringify(analysis, null, 2)}`)

    return new Response(
      JSON.stringify({
        success: true,
        analysis,
        failedKeys: failedKeys?.map(k => ({
          id: k.id.substring(0, 8),
          quotaUsed: k.daily_quota_used,
          quotaLimit: k.daily_quota_limit,
          errorCount: k.error_count,
          lastUsed: k.last_used_at,
          updated: k.updated_at
        })),
        rotationLogs: rotationLogs?.map(log => ({
          type: log.rotation_type,
          success: log.success,
          reason: log.reason,
          triggeredAt: log.rotation_triggered_at
        }))
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Debug function error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: 'Failed to debug YouTube API failures'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})