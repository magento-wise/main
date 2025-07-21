import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    console.log('🔄 Starting YouTube API key sync process')

    // Get all active YouTube API keys from user_api_keys table
    const { data: userYouTubeKeys, error: fetchError } = await supabase
      .from('user_api_keys')
      .select('*')
      .eq('api_provider', 'youtube')
      .eq('is_active', true)

    if (fetchError) {
      console.error('❌ Error fetching user YouTube API keys:', fetchError)
      throw fetchError
    }

    console.log(`📋 Found ${userYouTubeKeys?.length || 0} active YouTube API keys in user_api_keys`)

    let syncedCount = 0
    let skippedCount = 0

    for (const userKey of userYouTubeKeys || []) {
      console.log(`🔍 Processing key: ${userKey.api_name || 'Unnamed'} (${userKey.api_key.substring(0, 10)}...)`)

      // Check if this API key already exists in youtube_api_keys table
      const { data: existingKey, error: checkError } = await supabase
        .from('youtube_api_keys')
        .select('id, is_active')
        .eq('api_key', userKey.api_key)
        .maybeSingle()

      if (checkError) {
        console.error('❌ Error checking existing key:', checkError)
        continue
      }

      if (existingKey) {
        console.log(`⏭️  Key already exists in youtube_api_keys table, skipping`)
        
        // If the existing key is inactive, activate it
        if (!existingKey.is_active) {
          console.log(`🔄 Reactivating existing key in youtube_api_keys`)
          const { error: updateError } = await supabase
            .from('youtube_api_keys')
            .update({
              is_active: true,
              daily_quota_used: 0,
              error_count: 0,
              updated_at: new Date().toISOString()
            })
            .eq('id', existingKey.id)

          if (updateError) {
            console.error('❌ Error reactivating existing key:', updateError)
          } else {
            console.log('✅ Successfully reactivated existing key')
            syncedCount++
          }
        } else {
          skippedCount++
        }
        continue
      }

      // Insert new key into youtube_api_keys table
      const { error: insertError } = await supabase
        .from('youtube_api_keys')
        .insert({
          api_key: userKey.api_key,
          is_active: true,
          daily_quota_limit: 10000, // Default YouTube API quota
          daily_quota_used: 0,
          error_count: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })

      if (insertError) {
        console.error('❌ Error inserting key into youtube_api_keys:', insertError)
        continue
      }

      console.log('✅ Successfully synced key to youtube_api_keys table')
      syncedCount++
    }

    const summary = {
      success: true,
      message: `Sync completed: ${syncedCount} keys synced, ${skippedCount} keys skipped`,
      totalFound: userYouTubeKeys?.length || 0,
      syncedCount,
      skippedCount
    }

    console.log('✅ Sync process completed:', summary)

    return new Response(JSON.stringify(summary), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error('❌ Sync process failed:', error)
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})