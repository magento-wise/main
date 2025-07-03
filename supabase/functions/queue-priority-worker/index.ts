
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface QueueItem {
  id: string;
  client_id: string;
  customer_plan: string;
  customer_lifetime_value: number;
  urgency_level: string;
  created_at: string;
  status: string;
}

interface CustomerMetrics {
  support_tickets_count: number;
  recent_complaints: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log('🔄 Starting queue priority recalculation...')

    // Get all pending queue items
    const { data: queueItems, error: queueError } = await supabase
      .from('content_queue')
      .select('*')
      .eq('status', 'pending')

    if (queueError) {
      throw new Error(`Failed to fetch queue items: ${queueError.message}`)
    }

    if (!queueItems || queueItems.length === 0) {
      console.log('📋 No pending items found in queue')
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No pending items to process',
          processed: 0 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`📊 Processing ${queueItems.length} queue items...`)

    // Get customer data for LTV and plan information
    const customerIds = [...new Set(queueItems.map(item => item.client_id).filter(Boolean))]
    const { data: customers, error: customerError } = await supabase
      .from('customers')
      .select('id, strategy_settings, plan')
      .in('id', customerIds)

    if (customerError) {
      console.error('⚠️ Error fetching customer data:', customerError)
    }

    // Get support ticket metrics for retention risk calculation
    const { data: supportMetrics, error: supportError } = await supabase
      .from('support_tickets')
      .select('customer_id, priority, created_at')
      .in('customer_id', customerIds)
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())

    if (supportError) {
      console.error('⚠️ Error fetching support metrics:', supportError)
    }

    // Calculate priority scores and update queue
    const updates = []
    
    for (const item of queueItems) {
      try {
        const customer = customers?.find(c => c.id === item.client_id)
        const customerSupportTickets = supportMetrics?.filter(t => t.customer_id === item.client_id) || []
        
        // Extract customer plan and LTV
        const customerPlan = customer?.plan || item.customer_plan || 'starter'
        const strategySettings = customer?.strategy_settings as any || {}
        const customerLTV = strategySettings.lifetime_value || item.customer_lifetime_value || 0

        // Calculate priority score using the database function
        const { data: priorityResult, error: priorityError } = await supabase
          .rpc('calculate_business_priority_score', {
            p_customer_plan: customerPlan,
            p_customer_ltv: customerLTV,
            p_urgency_level: item.urgency_level,
            p_created_at: item.created_at,
            p_customer_id: item.client_id
          })

        if (priorityError) {
          console.error(`❌ Error calculating priority for item ${item.id}:`, priorityError)
          continue
        }

        updates.push({
          id: item.id,
          business_priority_score: priorityResult,
          customer_plan: customerPlan,
          customer_lifetime_value: customerLTV
        })

      } catch (error) {
        console.error(`❌ Error processing item ${item.id}:`, error)
        continue
      }
    }

    // Batch update all items
    console.log(`📝 Updating ${updates.length} items with new priority scores...`)
    
    for (const update of updates) {
      const { error: updateError } = await supabase
        .from('content_queue')
        .update({
          business_priority_score: update.business_priority_score,
          customer_plan: update.customer_plan,
          customer_lifetime_value: update.customer_lifetime_value
        })
        .eq('id', update.id)

      if (updateError) {
        console.error(`❌ Error updating item ${update.id}:`, updateError)
      }
    }

    // Update queue positions
    console.log('🔄 Recalculating queue positions...')
    const { error: positionError } = await supabase.rpc('update_queue_positions')
    
    if (positionError) {
      console.error('❌ Error updating queue positions:', positionError)
    } else {
      console.log('✅ Queue positions updated successfully')
    }

    // Update queue metrics
    const now = new Date()
    const today = now.toISOString().split('T')[0]
    
    const totalPending = queueItems.length
    const avgWaitTime = Math.round(totalPending * 10) // Rough estimate
    const processingSpeed = 6 // items per hour
    const queueHealth = Math.min(100, Math.max(0, 100 - (totalPending - 10) * 5))

    const { error: metricsError } = await supabase
      .from('queue_metrics')
      .upsert({
        metric_date: today,
        total_pending: totalPending,
        avg_wait_time_minutes: avgWaitTime,
        processing_speed_per_hour: processingSpeed,
        queue_health_score: queueHealth,
        updated_at: now.toISOString()
      }, {
        onConflict: 'metric_date'
      })

    if (metricsError) {
      console.error('⚠️ Error updating queue metrics:', metricsError)
    }

    console.log('✅ Queue priority recalculation completed successfully')

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Queue priority recalculation completed',
        processed: updates.length,
        totalPending,
        avgWaitTime,
        queueHealth
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ Queue priority worker error:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Internal server error',
        success: false 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
