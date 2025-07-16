import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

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
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('🔍 Updating system health check...');

    // עדכון הזמן האחרון של בדיקה
    const { data: updateResult, error: updateError } = await supabase
      .rpc('update_system_health_check');

    if (updateError) {
      console.error('❌ Error updating system health:', updateError);
      throw updateError;
    }

    console.log('✅ System health check updated successfully');

    // שליפת הסטטוס הנוכחי
    const { data: currentStatus, error: statusError } = await supabase
      .from('system_config')
      .select('last_global_check, enable_auto_monitoring')
      .order('id', { ascending: false })
      .limit(1)
      .single();

    if (statusError) {
      console.error('❌ Error fetching current status:', statusError);
      throw statusError;
    }

    const response = {
      success: true,
      message: 'System health check updated successfully',
      data: {
        last_global_check: currentStatus.last_global_check,
        enable_auto_monitoring: currentStatus.enable_auto_monitoring,
        updated_at: new Date().toISOString()
      }
    };

    console.log('📊 Updated system status:', response.data);

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('❌ System health update failed:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to update system health'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});