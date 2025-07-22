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

    // Get active YouTube API keys with available quota
    const { data: apiKeys, error: keysError } = await supabase
      .from('youtube_api_keys')
      .select('*')
      .eq('is_active', true)
      .order('daily_quota_used', { ascending: true })
      .limit(fallbackCount)

    if (keysError) {
      console.error('❌ Error fetching API keys:', keysError)
      return new Response(
        JSON.stringify({ error: 'Failed to fetch API keys', success: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!apiKeys || apiKeys.length === 0) {
      console.warn('⚠️ No active YouTube API keys found')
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
    console.log(`✅ Selected API key: ${selectedKey.id} (quota used: ${selectedKey.daily_quota_used}/${selectedKey.daily_quota_limit})`)

    return new Response(
      JSON.stringify({
        success: true,
        primaryKey: selectedKey.api_key,
        fallbackKeys: availableKeys.slice(1).map(key => key.api_key),
        selectedKeyId: selectedKey.id,
        quotaRemaining: selectedKey.daily_quota_limit - selectedKey.daily_quota_used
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