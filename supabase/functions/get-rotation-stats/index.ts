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

    const { user_id } = await req.json()
    console.log(`📊 Getting rotation stats for user: ${user_id}`)

    // Get rotation stats using the rotation_api_keys view
    const { data: rotationKeys, error: rotationError } = await supabase
      .from('rotation_api_keys')
      .select('*')

    if (rotationError) {
      console.error('❌ Error fetching rotation keys:', rotationError)
      throw new Error(`Failed to fetch rotation data: ${rotationError.message}`)
    }

    // Calculate statistics
    const totalKeys = rotationKeys?.length || 0
    const activeKeys = rotationKeys?.filter(key => key.is_active)?.length || 0
    const userKeys = rotationKeys?.filter(key => key.source_type === 'user' && key.user_id === user_id)?.length || 0
    const systemKeys = rotationKeys?.filter(key => key.source_type !== 'user')?.length || 0

    // Calculate usage statistics
    const highUsageKeys = rotationKeys?.filter(key => {
      if (key.daily_limit && key.daily_usage) {
        return (key.daily_usage / key.daily_limit) > 0.8
      }
      return false
    })?.length || 0

    const errorKeys = rotationKeys?.filter(key => key.error_count > 0)?.length || 0

    // Get provider breakdown
    const providerStats = {}
    rotationKeys?.forEach(key => {
      const provider = key.provider
      if (!providerStats[provider]) {
        providerStats[provider] = { total: 0, active: 0 }
      }
      providerStats[provider].total++
      if (key.is_active) {
        providerStats[provider].active++
      }
    })

    const stats = {
      totalKeys,
      activeKeys,
      userKeys,
      systemKeys,
      highUsageKeys,
      errorKeys,
      providerStats,
      lastUpdated: new Date().toISOString()
    }

    console.log(`✅ Rotation stats calculated:`, stats)

    return new Response(
      JSON.stringify({
        success: true,
        data: stats
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Get rotation stats error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: 'Failed to get rotation statistics'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})