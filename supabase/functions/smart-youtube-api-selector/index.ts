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
    } else {
      console.warn('⚠️ No active platform YouTube API keys found, falling back to legacy table')
    }

    // Fallback to legacy youtube_api_keys table
    const { data: apiKeys, error: keysError } = await supabase
      .from('youtube_api_keys')
      .select('*')
      .eq('is_active', true)
      .order('daily_quota_used', { ascending: true })
      .limit(fallbackCount)

    if (keysError) {
      console.error('❌ Error fetching legacy API keys:', keysError)
      return new Response(
        JSON.stringify({ error: 'Failed to fetch API keys from all sources', success: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!apiKeys || apiKeys.length === 0) {
      console.warn('⚠️ No active YouTube API keys found in any table')
      return new Response(
        JSON.stringify({ error: 'No active API keys available', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Find keys with sufficient quota
    const availableKeys = apiKeys.filter(key => 
      (key.daily_quota_limit - key.daily_quota_used) >= requiredQuota
    )

    if (availableKeys.length === 0) {
      console.warn('⚠️ No API keys with sufficient quota available')
      return new Response(
        JSON.stringify({ 
          error: 'No API keys with sufficient quota available', 
          success: false,
          quotaExhausted: true 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const selectedKey = availableKeys[0]
    console.log(`✅ Selected legacy API key: ${selectedKey.id} (quota used: ${selectedKey.daily_quota_used}/${selectedKey.daily_quota_limit})`)

    return new Response(
      JSON.stringify({
        success: true,
        primaryKey: selectedKey.api_key,
        fallbackKeys: availableKeys.slice(1).map(key => key.api_key),
        selectedKeyId: selectedKey.id,
        quotaRemaining: selectedKey.daily_quota_limit - selectedKey.daily_quota_used,
        keySource: 'legacy'
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Smart API selector error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error', success: false }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})