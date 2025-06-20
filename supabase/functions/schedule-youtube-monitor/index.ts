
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
    console.log('🕐 Scheduled YouTube monitoring check started...')

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Check if auto monitoring is enabled
    const { data: config } = await supabase
      .from('system_config')
      .select('enable_auto_monitoring, monitoring_interval_hours, last_global_check')
      .single()

    if (!config?.enable_auto_monitoring) {
      console.log('⏸️ Auto monitoring is disabled, skipping...')
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'Auto monitoring disabled',
        skipped: true 
      }), { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Check if enough time has passed since last check
    const lastCheck = config.last_global_check ? new Date(config.last_global_check) : new Date(0)
    const intervalHours = config.monitoring_interval_hours || 6
    const nextCheckTime = new Date(lastCheck.getTime() + (intervalHours * 60 * 60 * 1000))
    const now = new Date()

    if (now < nextCheckTime) {
      const minutesUntilNext = Math.round((nextCheckTime.getTime() - now.getTime()) / (1000 * 60))
      console.log(`⏰ Next check scheduled in ${minutesUntilNext} minutes`)
      return new Response(JSON.stringify({ 
        success: true, 
        message: `Next check in ${minutesUntilNext} minutes`,
        nextCheck: nextCheckTime.toISOString()
      }), { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Trigger the YouTube monitoring function
    console.log('🚀 Triggering YouTube monitoring...')
    const { data: monitorResult, error: monitorError } = await supabase.functions.invoke('youtube-monitor', {
      body: { scheduled: true, trigger: 'cron' }
    })

    if (monitorError) {
      console.error('❌ Failed to trigger YouTube monitoring:', monitorError)
      throw monitorError
    }

    console.log('✅ YouTube monitoring completed successfully')
    console.log('📊 Results:', monitorResult)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Scheduled YouTube monitoring completed',
        results: monitorResult,
        nextCheck: new Date(now.getTime() + (intervalHours * 60 * 60 * 1000)).toISOString()
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ Scheduled YouTube monitoring failed:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to run scheduled monitoring',
        success: false 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
