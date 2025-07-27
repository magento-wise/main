import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🔄 Starting reset of failed YouTube API keys...');
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Reset all failed YouTube API keys to active status
    const { data: failedKeys, error: fetchError } = await supabase
      .from('platform_api_keys')
      .select('id, api_key, status, error_count')
      .eq('provider', 'youtube')
      .eq('status', 'failed');

    if (fetchError) {
      throw new Error(`Failed to fetch failed keys: ${fetchError.message}`);
    }

    console.log(`Found ${failedKeys?.length || 0} failed YouTube keys to reset`);

    if (!failedKeys || failedKeys.length === 0) {
      return new Response(JSON.stringify({
        success: true,
        message: 'No failed keys found to reset',
        keysReset: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Reset all failed keys to active
    const { error: updateError } = await supabase
      .from('platform_api_keys')
      .update({
        status: 'active',
        error_count: 0,
        updated_at: new Date().toISOString()
      })
      .eq('provider', 'youtube')
      .eq('status', 'failed');

    if (updateError) {
      throw new Error(`Failed to reset keys: ${updateError.message}`);
    }

    console.log(`✅ Successfully reset ${failedKeys.length} YouTube keys to active status`);

    return new Response(JSON.stringify({
      success: true,
      message: `Successfully reset ${failedKeys.length} YouTube API keys to active status`,
      keysReset: failedKeys.length,
      resetKeys: failedKeys.map(key => ({
        id: key.id,
        previousStatus: key.status,
        previousErrorCount: key.error_count
      }))
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('❌ Error resetting failed YouTube keys:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});