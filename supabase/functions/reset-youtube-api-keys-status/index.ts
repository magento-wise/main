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

    console.log('🔄 Starting YouTube API keys status reset...')

    // קבלת כל המפתחות הכושלים
    const { data: failedKeys, error: keysError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .eq('status', 'failed')

    if (keysError) {
      throw new Error(`Failed to fetch failed keys: ${keysError.message}`)
    }

    if (!failedKeys || failedKeys.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No failed YouTube keys found',
          keysReset: 0
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`📋 Found ${failedKeys.length} failed YouTube keys`)

    // בדיקת תקינות מפתחות לפני איפוס
    const validKeys = []
    const stillFailedKeys = []

    for (const key of failedKeys) {
      console.log(`🧪 Testing key ${key.id.substring(0, 8)}... (quota: ${key.daily_quota_used}/${key.daily_quota_limit})`)
      
      try {
        // בדיקה עם channel ID ציבורי (לא mine=true שדורש OAuth)
        const testResponse = await fetch(
          `https://www.googleapis.com/youtube/v3/channels?part=id&id=UCBJycsmduvYEL83R_U4JriQ&key=${key.api_key}`,
          { method: 'GET' }
        )

        if (testResponse.ok) {
          validKeys.push(key)
          console.log(`✅ Key ${key.id.substring(0, 8)} is working`)
        } else {
          const errorText = await testResponse.text()
          console.log(`❌ Key ${key.id.substring(0, 8)} still failed: ${testResponse.status} - ${errorText}`)
          stillFailedKeys.push({ ...key, error: errorText })
        }
      } catch (error) {
        console.log(`❌ Key ${key.id.substring(0, 8)} test error: ${error.message}`)
        stillFailedKeys.push({ ...key, error: error.message })
      }
    }

    console.log(`📊 Results: ${validKeys.length} valid, ${stillFailedKeys.length} still failed`)

    // איפוס הסטטוס של המפתחות התקינים
    let resetCount = 0
    if (validKeys.length > 0) {
      for (const key of validKeys) {
        const { error } = await supabase
          .from('platform_api_keys')
          .update({
            status: 'active',
            error_count: 0,
            last_error_message: null,
            updated_at: new Date().toISOString()
          })
          .eq('id', key.id)

        if (!error) {
          resetCount++
          console.log(`✅ Reset key ${key.id.substring(0, 8)} to active status`)
        } else {
          console.log(`❌ Failed to reset key ${key.id.substring(0, 8)}: ${error.message}`)
        }
      }
    }

    // עדכון לוג הסיבוב
    await supabase
      .from('api_key_rotation_log')
      .insert({
        rotation_type: 'status_reset',
        success: resetCount > 0,
        reason: 'Fixed incorrect failed status after faulty validation',
        metadata: {
          keysChecked: failedKeys.length,
          keysReset: resetCount,
          validKeysFound: validKeys.length,
          stillFailedKeys: stillFailedKeys.length,
          resetTimestamp: new Date().toISOString()
        },
        rotation_triggered_at: new Date().toISOString(),
        rotation_completed_at: new Date().toISOString()
      })

    const summary = {
      success: true,
      keysChecked: failedKeys.length,
      keysReset: resetCount,
      validKeysFound: validKeys.length,
      stillFailedKeys: stillFailedKeys.length,
      message: `Reset ${resetCount} YouTube API keys from failed to active status`,
      validKeys: validKeys.map(k => ({
        id: k.id.substring(0, 8),
        quotaUsed: k.daily_quota_used,
        quotaLimit: k.daily_quota_limit
      })),
      stillFailed: stillFailedKeys.map(k => ({
        id: k.id.substring(0, 8),
        quotaUsed: k.daily_quota_used,
        error: k.error
      }))
    }

    console.log(`🎉 Reset completed: ${JSON.stringify(summary, null, 2)}`)

    return new Response(
      JSON.stringify(summary),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Reset function error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: 'Failed to reset YouTube API keys status'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})