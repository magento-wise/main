import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// This function will be called by cron jobs for automated rotation
Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  console.log('⏰ Rotation Scheduler triggered');

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get the type of check to run
    const { rotationType = 'all' } = await req.json().catch(() => ({ rotationType: 'all' }));

    const results = {
      time_based: null,
      quota_based: null,
      request_based: null,
      auto_recovery: null,
      timestamp: new Date().toISOString()
    };

    const rotationServiceUrl = `${supabaseUrl}/functions/v1/api-rotation-automation`;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${supabaseKey}`
    };

    // Run different types of rotation checks
    if (rotationType === 'all' || rotationType === 'time_based') {
      console.log('🕐 Running time-based rotation...');
      try {
        const response = await fetch(rotationServiceUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({ operation: 'time_based_rotation' })
        });
        results.time_based = await response.json();
      } catch (error) {
        console.error('❌ Time-based rotation failed:', error);
        results.time_based = { error: error.message };
      }
    }

    if (rotationType === 'all' || rotationType === 'quota_based') {
      console.log('📊 Running quota-based rotation...');
      try {
        const response = await fetch(rotationServiceUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({ operation: 'quota_based_rotation' })
        });
        results.quota_based = await response.json();
      } catch (error) {
        console.error('❌ Quota-based rotation failed:', error);
        results.quota_based = { error: error.message };
      }
    }

    if (rotationType === 'all' || rotationType === 'request_based') {
      console.log('🔢 Running request-based rotation...');
      try {
        const response = await fetch(rotationServiceUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({ operation: 'request_based_rotation' })
        });
        results.request_based = await response.json();
      } catch (error) {
        console.error('❌ Request-based rotation failed:', error);
        results.request_based = { error: error.message };
      }
    }

    if (rotationType === 'all' || rotationType === 'auto_recovery') {
      console.log('🏥 Running auto-recovery...');
      try {
        const response = await fetch(rotationServiceUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({ operation: 'auto_recovery' })
        });
        results.auto_recovery = await response.json();
      } catch (error) {
        console.error('❌ Auto-recovery failed:', error);
        results.auto_recovery = { error: error.message };
      }
    }

    // Log the scheduled run results
    await supabase
      .from('system_health_checks')
      .insert({
        check_type: 'scheduled_rotation',
        status: 'completed',
        details: {
          rotation_type: rotationType,
          results: results,
          total_operations: Object.values(results).filter(r => r !== null).length
        },
        recommendations: []
      });

    console.log('✅ Rotation scheduler completed successfully');

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Rotation scheduler completed',
        results: results
      }),
      { headers: corsHeaders }
    );

  } catch (error) {
    console.error('❌ Rotation scheduler error:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { status: 500, headers: corsHeaders }
    );
  }
});