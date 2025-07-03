
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🔄 Resetting YouTube API quotas...')

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get current quota status before reset
    const { data: beforeReset } = await supabase
      .from('youtube_api_keys')
      .select('id, daily_quota_used, daily_quota_limit, error_count')
      .eq('is_active', true)

    console.log('📊 Quota status before reset:')
    beforeReset?.forEach(key => {
      console.log(`Key ${key.id}: ${key.daily_quota_used}/${key.daily_quota_limit} used, ${key.error_count} errors`)
    })

    // Reset all YouTube API key quotas and error counts
    const { data, error } = await supabase
      .from('youtube_api_keys')
      .update({
        daily_quota_used: 0,
        error_count: 0,
        last_error: null,
        updated_at: new Date().toISOString()
      })
      .eq('is_active', true)
      .select()

    if (error) {
      throw new Error(`Failed to reset quotas: ${error.message}`)
    }

    console.log(`✅ Reset quotas for ${data?.length || 0} API keys`)

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully reset quotas and errors for ${data?.length || 0} API keys`,
        resetKeys: data?.length || 0,
        beforeReset: beforeReset || []
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ Failed to reset YouTube quotas:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to reset YouTube quotas',
        success: false
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
