import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    });
  }

  try {
    console.log('🔧 Testing RLS fix for service role access...');
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Test 1: Access platform_api_keys
    const { data: platformKeys, error: platformError } = await supabase
      .from('platform_api_keys')
      .select('id, provider, status')
      .eq('provider', 'youtube')
      .limit(5);

    // Test 2: Access external_api_keys
    const { data: externalKeys, error: externalError } = await supabase
      .from('external_api_keys')
      .select('id, provider, status')
      .eq('provider', 'youtube')
      .limit(5);

    // Test 3: Access youtube_api_keys
    const { data: youtubeKeys, error: youtubeError } = await supabase
      .from('youtube_api_keys')
      .select('id, is_active, daily_quota_used')
      .limit(5);

    const results = {
      platform_api_keys: {
        success: !platformError,
        error: platformError?.message || null,
        count: platformKeys?.length || 0,
        keys: platformKeys?.slice(0, 2) || []
      },
      external_api_keys: {
        success: !externalError,
        error: externalError?.message || null,
        count: externalKeys?.length || 0,
        keys: externalKeys?.slice(0, 2) || []
      },
      youtube_api_keys: {
        success: !youtubeError,
        error: youtubeError?.message || null,
        count: youtubeKeys?.length || 0,
        keys: youtubeKeys?.slice(0, 2) || []
      }
    };

    const allSuccess = results.platform_api_keys.success && 
                      results.external_api_keys.success && 
                      results.youtube_api_keys.success;

    console.log('✅ RLS test results:', results);

    return new Response(
      JSON.stringify({
        success: allSuccess,
        message: allSuccess ? 'RLS fix successful - service role can access API keys' : 'RLS fix failed - some tables still blocked',
        results,
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: allSuccess ? 200 : 500
      }
    );

  } catch (error: any) {
    console.error('❌ RLS test failed:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
}); 