import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface APISelectionRequest {
  operation: string
  requiredQuota: number
  fallbackCount?: number
}

Deno.serve(async (req) => {
  console.log('🔍 Smart YouTube API Selector called')

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Parse request body
    const body = await req.json()
    const { operation, requiredQuota, fallbackCount = 3 } = body as APISelectionRequest

    console.log(`🎯 Smart API selection for operation: ${operation}, quota needed: ${requiredQuota}`)

    // First try the new platform_api_keys table
    const { data: platformKeys, error: platformKeysError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .eq('status', 'active')
      .order('daily_quota_used', { ascending: true })
      .limit(fallbackCount)

    if (platformKeysError) {
      console.error('❌ Error fetching platform API keys:', platformKeysError)
    }

    // If we have platform keys, use them
    if (platformKeys && platformKeys.length > 0) {
      console.log(`✅ Found ${platformKeys.length} active platform YouTube API keys`)
      
      // Find keys with sufficient quota
      const availableKeys = platformKeys.filter(key => 
        (key.daily_quota_limit - key.daily_quota_used) >= requiredQuota
      )

      if (availableKeys.length > 0) {
        const selectedKey = availableKeys[0]
        console.log(`✅ Selected platform API key: ${selectedKey.id} (quota used: ${selectedKey.daily_quota_used}/${selectedKey.daily_quota_limit})`)

        return new Response(
          JSON.stringify({
            success: true,
            primaryKey: selectedKey.api_key,
            fallbackKeys: availableKeys.slice(1).map(key => key.api_key),
            selectedKeyId: selectedKey.id,
            quotaRemaining: selectedKey.daily_quota_limit - selectedKey.daily_quota_used,
            keySource: 'platform'
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      } else {
        console.warn('⚠️ No platform API keys with sufficient quota available')
      }
    }

    // Fallback to external_api_keys table
    console.log('🔄 Falling back to external_api_keys table...')
    const { data: externalKeys, error: externalKeysError } = await supabase
      .from('external_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .eq('status', 'active')
      .order('daily_usage', { ascending: true })
      .limit(fallbackCount)

    if (externalKeysError) {
      console.error('❌ Error fetching external API keys:', externalKeysError)
    }

    if (externalKeys && externalKeys.length > 0) {
      console.log(`✅ Found ${externalKeys.length} active external YouTube API keys`)
      
      // Find keys with sufficient quota
      const availableKeys = externalKeys.filter(key => 
        (key.daily_limit - key.daily_usage) >= requiredQuota
      )

      if (availableKeys.length > 0) {
        const selectedKey = availableKeys[0]
        console.log(`✅ Selected external API key: ${selectedKey.id} (quota used: ${selectedKey.daily_usage}/${selectedKey.daily_limit})`)

        return new Response(
          JSON.stringify({
            success: true,
            primaryKey: selectedKey.api_key,
            fallbackKeys: availableKeys.slice(1).map(key => key.api_key),
            selectedKeyId: selectedKey.id,
            quotaRemaining: selectedKey.daily_limit - selectedKey.daily_usage,
            keySource: 'external'
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      } else {
        console.warn('⚠️ No external API keys with sufficient quota available')
      }
    }

    // No keys available from either source
    console.warn('⚠️ No active YouTube API keys found in either platform_api_keys or external_api_keys')
    return new Response(
      JSON.stringify({ error: 'No active API keys available', success: false }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Smart API selector error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error', success: false }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})