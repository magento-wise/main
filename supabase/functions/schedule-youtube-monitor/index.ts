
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

    // Check if auto monitoring is enabled globally
    const { data: config } = await supabase
      .from('system_config')
      .select('enable_auto_monitoring, monitoring_interval_hours, last_global_check')
      .single()

    if (!config?.enable_auto_monitoring) {
      console.log('⏸️ Auto monitoring is disabled globally, skipping...')
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'Auto monitoring disabled globally',
        skipped: true 
      }), { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Check if enough time has passed since last global check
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

    // Get all customers with active channels and their preferences
    const { data: customers, error: customersError } = await supabase
      .from('customers')
      .select(`
        id, 
        user_id,
        email, 
        full_name,
        automation_status,
        strategy_settings,
        youtube_channels!inner(*)
      `)
      .eq('automation_status', 'active')
      .eq('youtube_channels.active_status', true)
      .eq('youtube_channels.monitoring_enabled', true)

    if (customersError) {
      throw new Error(`Failed to fetch customers: ${customersError.message}`)
    }

    if (!customers || customers.length === 0) {
      console.log('👥 No customers with active channels found for monitoring')
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'No customers with active channels found',
        processed: 0
      }), { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    console.log(`👥 Found ${customers.length} customers with active channels to monitor`)

    let totalProcessed = 0
    let totalArticlesCreated = 0
    const customerResults = []

    // Process each customer's channels
    for (const customer of customers) {
      try {
        console.log(`🔍 Processing customer: ${customer.email} (${customer.full_name})`)
        
        // Check customer-specific preferences for monitoring interval
        const customerInterval = customer.strategy_settings?.monitoringInterval || intervalHours
        const customerLastCheck = customer.strategy_settings?.lastMonitoringCheck
        
        // If customer has specific timing preferences, check them
        if (customerLastCheck) {
          const lastCustomerCheck = new Date(customerLastCheck)
          const nextCustomerCheck = new Date(lastCustomerCheck.getTime() + (customerInterval * 60 * 60 * 1000))
          
          if (now < nextCustomerCheck) {
            console.log(`⏰ Skipping ${customer.email} - next check in ${Math.round((nextCustomerCheck.getTime() - now.getTime()) / (1000 * 60))} minutes`)
            continue
          }
        }

        // Trigger YouTube monitoring for this specific customer
        console.log(`🚀 Triggering YouTube monitoring for customer: ${customer.email}`)
        const { data: monitorResult, error: monitorError } = await supabase.functions.invoke('youtube-monitor', {
          body: { 
            scheduled: true, 
            trigger: 'cron',
            userId: customer.user_id,
            userEmail: customer.email,
            timestamp: now.toISOString()
          }
        })

        if (monitorError) {
          console.error(`❌ Failed to trigger monitoring for ${customer.email}:`, monitorError)
          customerResults.push({
            customerId: customer.id,
            customerEmail: customer.email,
            success: false,
            error: monitorError.message
          })
          continue
        }

        // Update customer's last monitoring check time
        await supabase
          .from('customers')
          .update({
            strategy_settings: {
              ...customer.strategy_settings,
              lastMonitoringCheck: now.toISOString()
            }
          })
          .eq('id', customer.id)

        const articlesCreated = monitorResult?.articlesCreated || 0
        totalArticlesCreated += articlesCreated
        totalProcessed++

        customerResults.push({
          customerId: customer.id,
          customerEmail: customer.email,
          success: true,
          articlesCreated: articlesCreated,
          channelsProcessed: monitorResult?.processed || 0,
          message: monitorResult?.message
        })

        console.log(`✅ Completed monitoring for ${customer.email}: ${articlesCreated} articles created`)

      } catch (customerError) {
        console.error(`❌ Error processing customer ${customer.email}:`, customerError)
        customerResults.push({
          customerId: customer.id,
          customerEmail: customer.email,
          success: false,
          error: customerError.message
        })
      }
    }

    // Update global last check time
    await supabase
      .from('system_config')
      .update({ 
        last_global_check: now.toISOString()
      })
      .eq('id', config.id)

    console.log(`🎉 Scheduled monitoring cycle complete. Processed ${totalProcessed} customers, created ${totalArticlesCreated} articles`)

    return new Response(
      JSON.stringify({
        success: true,
        message: `Scheduled monitoring completed for ${totalProcessed} customers`,
        totalCustomersProcessed: totalProcessed,
        totalArticlesCreated: totalArticlesCreated,
        customerResults: customerResults,
        nextGlobalCheck: new Date(now.getTime() + (intervalHours * 60 * 60 * 1000)).toISOString()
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
