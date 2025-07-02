import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
};

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

serve(async (req) => {
  console.log('🌐 YouTube Monitor function called with method:', req.method);

  // Handle CORS preflight requests FIRST
  if (req.method === 'OPTIONS') {
    console.log('🌐 Handling CORS preflight request');
    return new Response(null, { 
      status: 200,
      headers: corsHeaders
    });
  }

  try {
    console.log('🚀 YouTube Monitor Edge Function started');
    
    const { customerId, customerEmail, previewMode = false, manual = false } = await req.json();

    console.log(`🚀 YouTube monitoring ${previewMode ? 'preview mode' : 'full mode'} triggered for customer ${customerEmail}`);

    // Validate required parameters
    if (!customerId) {
      throw new Error('Customer ID is required');
    }

    // Simple response for now to test basic functionality
    return new Response(JSON.stringify({
      success: true,
      message: 'YouTube monitor function is working',
      previewMode,
      customerId,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ YouTube monitor error:', error);
    
    return new Response(JSON.stringify({ 
      error: error.message,
      success: false,
      stack: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});