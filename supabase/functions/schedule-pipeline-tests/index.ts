import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('⏰ Scheduled Pipeline Test Started');
    
    const { testType = 'full', alertOnFailure = true } = await req.json();

    // Initialize Supabase client
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Call the test function
    const { data: testResult, error: testError } = await supabase.functions.invoke('test-pipeline-functions', {
      body: {
        testSpecificFunction: testType === 'quick' ? null : undefined,
        includeSlowTests: testType === 'full'
      }
    });

    if (testError) {
      console.error('❌ Pipeline test failed:', testError);
      
      if (alertOnFailure) {
        await sendAlert(supabase, {
          type: 'pipeline_test_failure',
          title: 'Pipeline Test Failed',
          message: `Scheduled pipeline test failed: ${testError.message}`,
          severity: 'high'
        });
      }

      return new Response(JSON.stringify({
        success: false,
        error: testError.message
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const result = testResult.result;
    console.log(`📊 Test completed: ${result.overallStatus}`);

    // Send alert if any functions failed
    if (alertOnFailure && result.failedFunctions > 0) {
      await sendAlert(supabase, {
        type: 'pipeline_test_degraded',
        title: 'Pipeline Functions Degraded',
        message: `${result.failedFunctions} out of ${result.totalFunctions} pipeline functions failed. Overall status: ${result.overallStatus}`,
        severity: result.overallStatus === 'failed' ? 'high' : 'medium',
        details: result
      });
    }

    // Log the test result
    console.log(`✅ Scheduled test completed successfully`);
    console.log(`📈 Results: ${result.successfulFunctions} succeeded, ${result.failedFunctions} failed`);

    return new Response(JSON.stringify({
      success: true,
      result: result,
      scheduled: true,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ Scheduled pipeline test failed:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      details: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function sendAlert(supabase: any, alert: {
  type: string;
  title: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  details?: any;
}) {
  try {
    // Store alert in database
    await supabase
      .from('system_alerts')
      .insert({
        alert_type: alert.type,
        title: alert.title,
        message: alert.message,
        severity: alert.severity,
        details: alert.details,
        created_at: new Date().toISOString(),
        is_resolved: false
      });

    // Send webhook notification if configured
    const { data: webhookSettings } = await supabase
      .from('webhook_settings')
      .select('*')
      .eq('is_active', true)
      .eq('alert_types', alert.type)
      .maybeSingle();

    if (webhookSettings?.webhook_url) {
      try {
        await fetch(webhookSettings.webhook_url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            alert: alert,
            timestamp: new Date().toISOString()
          })
        });
      } catch (webhookError) {
        console.error('Failed to send webhook alert:', webhookError);
      }
    }

    console.log(`🚨 Alert sent: ${alert.title}`);
  } catch (alertError) {
    console.error('Failed to send alert:', alertError);
  }
} 