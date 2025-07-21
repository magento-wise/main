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
    console.log('🚀 YouTube API key sync function started')
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('❌ Missing Supabase environment variables')
      throw new Error('Missing Supabase environment variables')
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    console.log('✅ Supabase client initialized')

    // Get all active YouTube API keys from user_api_keys table
    console.log('🔍 Fetching YouTube API keys from user_api_keys table...')
    const { data: userYouTubeKeys, error: fetchError } = await supabase
      .from('user_api_keys')
      .select('*')
      .eq('api_provider', 'youtube')
      .eq('is_active', true)

    if (fetchError) {
      console.error('❌ Error fetching user YouTube API keys:', fetchError)
      throw new Error(`Database error: ${fetchError.message}`)
    }

    console.log(`📋 Found ${userYouTubeKeys?.length || 0} active YouTube API keys in user_api_keys`)

    if (!userYouTubeKeys || userYouTubeKeys.length === 0) {
      return new Response(JSON.stringify({
        success: true,
        message: 'No YouTube API keys found to sync',
        totalFound: 0,
        syncedCount: 0,
        skippedCount: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    let syncedCount = 0
    let skippedCount = 0

    for (const userKey of userYouTubeKeys) {
      try {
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
          console.log(`⏭️  Key already exists in youtube_api_keys table`)
          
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
            console.log('✅ Key is already active, skipping')
            skippedCount++
          }
          continue
        }

        // Insert new key into youtube_api_keys table
        console.log('➕ Inserting new key into youtube_api_keys table')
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
      } catch (keyError) {
        console.error('❌ Error processing individual key:', keyError)
        continue
      }
    }

    const summary = {
      success: true,
      message: `Sync completed: ${syncedCount} keys synced, ${skippedCount} keys skipped`,
      totalFound: userYouTubeKeys.length,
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
      error: error.message || 'Unknown error occurred',
      details: error.toString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})