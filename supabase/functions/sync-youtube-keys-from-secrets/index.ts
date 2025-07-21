import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    console.log('🔑 Starting YouTube API keys sync from secrets...')

    const secretKeys = [
      'YOUTUBE_API_KEY_2',
      'YOUTUBE_API_KEY_3', 
      'YOUTUBE_API_KEY_4'
    ]

    let syncedCount = 0

    for (const secretName of secretKeys) {
      const secretValue = Deno.env.get(secretName)
      
      if (!secretValue || secretValue.trim() === '') {
        console.log(`⚠️ Secret ${secretName} is empty or not found`)
        continue
      }

      // Check if this API key already exists
      const { data: existing } = await supabase
        .from('youtube_api_keys')
        .select('id')
        .eq('api_key', secretValue)
        .single()

      if (existing) {
        console.log(`✅ API key from ${secretName} already exists in database`)
        continue
      }

      // Insert new API key
      const { error } = await supabase
        .from('youtube_api_keys')
        .insert({
          api_key: secretValue,
          daily_quota_limit: 10000,
          daily_quota_used: 0,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })

      if (error) {
        console.error(`❌ Error inserting API key from ${secretName}:`, error)
        throw error
      }

      console.log(`✅ Successfully added API key from ${secretName}`)
      syncedCount++
    }

    // Reset quota for all existing keys to enable fresh rotation
    const { error: resetError } = await supabase
      .from('youtube_api_keys')
      .update({
        daily_quota_used: 0,
        error_count: 0,
        last_used_at: null,
        updated_at: new Date().toISOString()
      })
      .eq('is_active', true)

    if (resetError) {
      console.error('❌ Error resetting quotas:', resetError)
      throw resetError
    }

    console.log('🔄 Reset quotas for all active API keys')

    return new Response(
      JSON.stringify({
        success: true,
        message: `Synced ${syncedCount} new YouTube API keys and reset quotas`,
        syncedCount,
        totalSecrets: secretKeys.length
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('❌ Sync error:', error)
    return new Response(
      JSON.stringify({
        error: error.message,
        success: false
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})