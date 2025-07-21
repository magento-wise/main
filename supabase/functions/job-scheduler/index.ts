import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const url = new URL(req.url)
    const action = url.pathname.split('/').pop()

    switch (action) {
      case 'schedule-job':
        return await scheduleJob(req, supabase)
      case 'cancel-job':
        return await cancelJob(req, supabase)
      case 'run-due-jobs':
        return await runDueJobs(supabase)
      case 'update-recurring':
        return await updateRecurringJobs(supabase)
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        )
    }

  } catch (error) {
    console.error('Job scheduler error:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})

// Schedule a new job
async function scheduleJob(req: Request, supabase: any) {
  const { 
    jobType, 
    jobData, 
    scheduledFor, 
    priority = 'normal',
    userId,
    customerId,
    recurring,
    cronSchedule
  } = await req.json()

  console.log(`📅 Scheduling ${recurring ? 'recurring' : 'one-time'} job: ${jobType}`)

  if (recurring && cronSchedule) {
    // Schedule recurring job
    const nextRun = calculateNextRun(cronSchedule)
    
    const { data: recurringJob, error } = await supabase
      .from('recurring_jobs')
      .insert({
        user_id: userId,
        customer_id: customerId,
        job_type: jobType,
        job_data: jobData,
        cron_schedule: cronSchedule,
        next_run_at: nextRun,
        is_active: true
      })
      .select()
      .single()

    if (error) throw error

    return new Response(
      JSON.stringify({ 
        success: true, 
        recurringJob,
        nextRun 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } else {
    // Schedule one-time job
    const { data: scheduledJob, error } = await supabase
      .from('scheduled_jobs')
      .insert({
        user_id: userId,
        customer_id: customerId,
        job_type: jobType,
        job_data: jobData,
        scheduled_for: scheduledFor,
        priority,
        status: 'scheduled'
      })
      .select()
      .single()

    if (error) throw error

    return new Response(
      JSON.stringify({ 
        success: true, 
        scheduledJob 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
}

// Cancel a scheduled job
async function cancelJob(req: Request, supabase: any) {
  const { jobId, jobType } = await req.json()

  console.log(`❌ Cancelling job: ${jobId}`)

  const table = jobType === 'recurring' ? 'recurring_jobs' : 'scheduled_jobs'
  const updateData = jobType === 'recurring' 
    ? { is_active: false }
    : { status: 'cancelled' }

  const { error } = await supabase
    .from(table)
    .update(updateData)
    .eq('id', jobId)

  if (error) throw error

  return new Response(
    JSON.stringify({ 
      success: true,
      message: `Job ${jobId} cancelled successfully`
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

// Run jobs that are due
async function runDueJobs(supabase: any) {
  console.log('⏰ Checking for due jobs...')

  const now = new Date().toISOString()
  let jobsProcessed = 0
  let jobsFailed = 0

  // Get due scheduled jobs
  const { data: dueJobs, error: scheduledError } = await supabase
    .from('scheduled_jobs')
    .select('*')
    .eq('status', 'scheduled')
    .lte('scheduled_for', now)
    .order('priority', { ascending: false })
    .order('scheduled_for', { ascending: true })
    .limit(10) // Process max 10 jobs per run

  if (scheduledError) {
    console.error('Error fetching scheduled jobs:', scheduledError)
  } else {
    for (const job of dueJobs || []) {
      try {
        await processJob(supabase, job)
        jobsProcessed++
      } catch (error) {
        console.error(`Failed to process job ${job.id}:`, error)
        
        // Update job with error and retry logic
        const newRetryCount = (job.retry_count || 0) + 1
        const shouldRetry = newRetryCount <= job.max_retries
        
        await supabase
          .from('scheduled_jobs')
          .update({
            status: shouldRetry ? 'scheduled' : 'failed',
            error_message: error.message,
            retry_count: newRetryCount,
            scheduled_for: shouldRetry ? new Date(Date.now() + 300000).toISOString() : null // Retry in 5 minutes
          })
          .eq('id', job.id)

        jobsFailed++
      }
    }
  }

  return new Response(
    JSON.stringify({ 
      success: true,
      jobsProcessed,
      jobsFailed,
      message: `Processed ${jobsProcessed} jobs, ${jobsFailed} failed`
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

// Update recurring jobs and create scheduled instances
async function updateRecurringJobs(supabase: any) {
  console.log('🔄 Updating recurring jobs...')

  const now = new Date()
  
  // Get recurring jobs that are due to run
  const { data: recurringJobs, error } = await supabase
    .from('recurring_jobs')
    .select('*')
    .eq('is_active', true)
    .or(`next_run_at.is.null,next_run_at.lte.${now.toISOString()}`)

  if (error) {
    console.error('Error fetching recurring jobs:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }

  let jobsScheduled = 0

  for (const recurringJob of recurringJobs || []) {
    try {
      // Calculate next run time
      const nextRun = calculateNextRun(recurringJob.cron_schedule)
      
      // Create a scheduled job instance
      const { error: insertError } = await supabase
        .from('scheduled_jobs')
        .insert({
          user_id: recurringJob.user_id,
          customer_id: recurringJob.customer_id,
          job_type: recurringJob.job_type,
          job_data: recurringJob.job_data,
          scheduled_for: now.toISOString(),
          priority: 'normal',
          status: 'scheduled'
        })

      if (insertError) throw insertError

      // Update recurring job with next run time
      const { error: updateError } = await supabase
        .from('recurring_jobs')
        .update({
          last_run_at: now.toISOString(),
          next_run_at: nextRun
        })
        .eq('id', recurringJob.id)

      if (updateError) throw updateError

      jobsScheduled++
    } catch (error) {
      console.error(`Failed to schedule recurring job ${recurringJob.id}:`, error)
    }
  }

  return new Response(
    JSON.stringify({ 
      success: true,
      jobsScheduled,
      message: `Scheduled ${jobsScheduled} recurring job instances`
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

// Process a single job
async function processJob(supabase: any, job: any) {
  console.log(`🏃 Processing job: ${job.id} (${job.job_type})`)

  // Update job status to running
  await supabase
    .from('scheduled_jobs')
    .update({ 
      status: 'running',
      started_at: new Date().toISOString()
    })
    .eq('id', job.id)

  // Call the job processor
  const { data: result, error } = await supabase.functions.invoke('job-processor', {
    body: {
      jobType: job.job_type,
      jobData: job.job_data,
      userId: job.user_id,
      customerId: job.customer_id
    }
  })

  // Update job status based on result
  const status = error || !result?.success ? 'failed' : 'completed'
  const errorMessage = error?.message || result?.error || null

  await supabase
    .from('scheduled_jobs')
    .update({
      status,
      completed_at: new Date().toISOString(),
      error_message: errorMessage
    })
    .eq('id', job.id)

  if (error || !result?.success) {
    throw new Error(errorMessage || 'Job processing failed')
  }
}

// Simple cron parser for basic scheduling (you might want to use a proper cron library)
function calculateNextRun(cronSchedule: string): string {
  // This is a simplified implementation - in production use a proper cron parser
  const now = new Date()
  
  // For demo purposes, handle some common patterns
  switch (cronSchedule) {
    case '0 */2 * * *': // Every 2 hours
      return new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString()
    case '0 0 * * *': // Daily at midnight
      const tomorrow = new Date(now)
      tomorrow.setDate(tomorrow.getDate() + 1)
      tomorrow.setHours(0, 0, 0, 0)
      return tomorrow.toISOString()
    case '0 8 * * *': // Daily at 8 AM
      const nextEight = new Date(now)
      nextEight.setHours(8, 0, 0, 0)
      if (nextEight <= now) {
        nextEight.setDate(nextEight.getDate() + 1)
      }
      return nextEight.toISOString()
    case '0 0 * * 1': // Weekly on Monday
      const nextMonday = new Date(now)
      nextMonday.setDate(now.getDate() + (1 + 7 - now.getDay()) % 7)
      nextMonday.setHours(0, 0, 0, 0)
      return nextMonday.toISOString()
    default:
      // Default to 1 hour from now
      return new Date(now.getTime() + 60 * 60 * 1000).toISOString()
  }
}