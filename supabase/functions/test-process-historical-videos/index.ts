import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🧪 Test Process Historical Videos Function')
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Test 1: Check if we have YouTube API keys
    console.log('🔍 Test 1: Checking YouTube API keys...')
    const { data: apiKeys, error: apiKeysError } = await supabase
      .from('platform_api_keys')
      .select('api_key, status, last_used_at')
      .eq('provider', 'youtube')
      .eq('status', 'active')
      .order('last_used_at', { ascending: false })
      .limit(1)

    console.log('API Keys result:', { apiKeys, apiKeysError })

    // Test 2: Check if we have any channels for yacov@ygl.co.il
    console.log('🔍 Test 2: Checking channels for yacov@ygl.co.il...')
    const { data: user, error: userError } = await supabase.auth.admin.getUserById('yacov@ygl.co.il')
    console.log('User lookup result:', { user, userError })

    if (user) {
      const { data: channels, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('user_id', user.user.id)

      console.log('Channels result:', { channels, channelsError })
    }

    // Test 3: Check duration settings
    console.log('🔍 Test 3: Checking duration settings...')
    const { data: durationSettings, error: durationError } = await supabase
      .from('youtube_duration_settings')
      .select('*')
      .limit(1)

    console.log('Duration settings result:', { durationSettings, durationError })

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Test completed successfully',
        tests: {
          apiKeys: { hasKeys: !!apiKeys?.length, error: apiKeysError?.message },
          user: { found: !!user, error: userError?.message },
          channels: { count: user ? channels?.length : 0, error: channelsError?.message },
          durationSettings: { hasSettings: !!durationSettings?.length, error: durationError?.message }
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('❌ Test failed:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Unknown error',
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
}) 