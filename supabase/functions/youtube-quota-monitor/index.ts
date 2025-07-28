import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Disable YouTube quota monitoring since no new content is being processed
Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🚀 YouTube quota monitoring DISABLED - no new content processing needed');

    // Return early - no need to monitor when no new content is being processed
    return new Response(
      JSON.stringify({
        success: true,
        message: 'YouTube quota monitoring disabled - no new content processing needed',
        monitoring_disabled: true,
        reason: 'No new YouTube content is being processed, so monitoring is unnecessary'
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('❌ Error in disabled quota monitor:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: 'Monitoring disabled but error occurred',
        details: error.message 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
})