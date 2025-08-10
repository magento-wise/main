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
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const url = new URL(req.url);
    const path = url.pathname.split('/').pop();

    switch (path) {
      case 'status':
        // Get current RLS status
        const { data: rlsStatus, error: statusError } = await supabase
          .rpc('get_rls_status');

        if (statusError) {
          throw new Error(`Failed to get RLS status: ${statusError.message}`);
        }

        // Get global RLS setting
        const { data: globalSetting, error: settingError } = await supabase
          .from('global_rls_settings')
          .select('setting_value')
          .eq('setting_key', 'rls_enabled')
          .single();

        return new Response(
          JSON.stringify({
            success: true,
            global_rls_enabled: globalSetting?.setting_value?.enabled ?? true,
            table_status: rlsStatus,
            timestamp: new Date().toISOString()
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        );

      case 'disable':
        // Disable RLS globally
        const { data: disableResult, error: disableError } = await supabase
          .rpc('toggle_rls_globally', { enable_rls: false });

        if (disableError) {
          throw new Error(`Failed to disable RLS: ${disableError.message}`);
        }

        return new Response(
          JSON.stringify({
            success: true,
            action: 'disabled',
            result: disableResult,
            message: 'RLS disabled globally across all tables',
            timestamp: new Date().toISOString()
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        );

      case 'enable':
        // Enable RLS globally
        const { data: enableResult, error: enableError } = await supabase
          .rpc('toggle_rls_globally', { enable_rls: true });

        if (enableError) {
          throw new Error(`Failed to enable RLS: ${enableError.message}`);
        }

        return new Response(
          JSON.stringify({
            success: true,
            action: 'enabled',
            result: enableResult,
            message: 'RLS enabled globally across all tables',
            timestamp: new Date().toISOString()
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        );

      case 'test':
        // Test database access with current RLS settings
        const testResults = {};
        
        // Test critical tables
        const criticalTables = [
          'processing_events',
          'articles', 
          'youtube_channels',
          'article_previews',
          'platform_api_keys',
          'youtube_api_keys'
        ];

        for (const table of criticalTables) {
          try {
            const { data, error } = await supabase
              .from(table)
              .select('*')
              .limit(1);
            
            testResults[table] = {
              accessible: !error,
              error: error?.message || null,
              count: data?.length || 0
            };
          } catch (err) {
            testResults[table] = {
              accessible: false,
              error: err.message,
              count: 0
            };
          }
        }

        return new Response(
          JSON.stringify({
            success: true,
            action: 'test',
            results: testResults,
            message: 'Database access test completed',
            timestamp: new Date().toISOString()
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        );

      default:
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Invalid endpoint. Use /status, /disable, /enable, or /test',
            available_endpoints: [
              'GET /status - Get current RLS status',
              'POST /disable - Disable RLS globally',
              'POST /enable - Enable RLS globally', 
              'GET /test - Test database access'
            ]
          }),
          { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400
          }
        );
    }

  } catch (error: any) {
    console.error('❌ RLS toggle error:', error);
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
