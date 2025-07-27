import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface QueueJob {
  id: string;
  call_id: string;
  job_type: 'speech_to_text' | 'audio_analysis' | 'ai_analysis' | 'generate_recommendations' | 'full_analysis';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'retrying';
  config: Record<string, any>;
  progress_percentage: number;
  current_step?: string;
  total_steps: number;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  estimated_completion?: string;
  worker_id?: string;
  worker_instance?: string;
  error_message?: string;
  error_details?: Record<string, any>;
  retry_count: number;
  max_retries: number;
  depends_on: string[];
  metadata: Record<string, any>;
}

const PROCESSING_FUNCTIONS = {
  speech_to_text: 'process-speech-to-text',
  audio_analysis: 'process-audio-analysis',
  ai_analysis: 'analyze-sales-call',
  generate_recommendations: 'generate-recommendations'
}

const WORKER_ID = `queue-processor-${crypto.randomUUID()}`
const WORKER_INSTANCE = Deno.env.get('DENO_DEPLOYMENT_ID') || 'local'

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client with service role key for queue operations
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    // Register this worker
    await supabaseClient.rpc('register_worker', {
      worker_id_param: WORKER_ID,
      worker_instance_param: WORKER_INSTANCE,
      worker_type_param: 'edge_function',
      supported_types: ['speech_to_text', 'audio_analysis', 'ai_analysis', 'generate_recommendations'],
      max_concurrent: 5
    })

    const results = []
    const maxJobs = 5 // Process up to 5 jobs concurrently

    // Process jobs concurrently
    for (let i = 0; i < maxJobs; i++) {
      // Get next job from queue
      const { data: jobData, error: jobError } = await supabaseClient.rpc('get_next_queue_job', {
        worker_id_param: WORKER_ID,
        supported_types: ['speech_to_text', 'audio_analysis', 'ai_analysis', 'generate_recommendations']
      })

      if (jobError) {
        console.error('Error getting next job:', jobError)
        continue
      }

      if (!jobData || jobData.length === 0) {
        break // No more jobs available
      }

      const job = jobData[0]
      console.log(`Processing job ${job.job_id}: ${job.job_type} for call ${job.call_id}`)

      // Process job asynchronously
      processJob(supabaseClient, job).then(result => {
        results.push(result)
      }).catch(error => {
        console.error(`Error processing job ${job.job_id}:`, error)
        results.push({
          jobId: job.job_id,
          callId: job.call_id,
          jobType: job.job_type,
          status: 'error',
          error: error.message
        })
      })
    }

    // Wait a bit for jobs to start processing
    await new Promise(resolve => setTimeout(resolve, 100))

    return new Response(
      JSON.stringify({
        message: 'Queue processing initiated',
        workerId: WORKER_ID,
        jobsStarted: results.length
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Queue processor error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Queue processor failed',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

// Process individual job
async function processJob(supabaseClient: any, job: any) {
  const startTime = Date.now()
  
  try {
    // Update progress to show job started
    await supabaseClient.rpc('update_job_progress', {
      job_id_param: job.job_id,
      progress_param: 10,
      current_step_param: `Starting ${job.job_type}...`
    })

    // Record start metric
    await supabaseClient.rpc('record_queue_metric', {
      metric_name_param: 'job_started',
      metric_value_param: 1,
      metric_type_param: 'counter',
      job_type_param: job.job_type,
      priority_param: job.priority,
      worker_id_param: WORKER_ID
    })

    // Call the appropriate processing function
    const functionName = PROCESSING_FUNCTIONS[job.job_type as keyof typeof PROCESSING_FUNCTIONS]
    if (!functionName) {
      throw new Error(`Unknown job type: ${job.job_type}`)
    }

    const functionUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/${functionName}`

    // Update progress
    await supabaseClient.rpc('update_job_progress', {
      job_id_param: job.job_id,
      progress_param: 30,
      current_step_param: `Processing ${job.job_type}...`
    })

    const processingResponse = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        callId: job.call_id,
        config: job.config,
        metadata: job.metadata
      })
    })

    if (processingResponse.ok) {
      const result = await processingResponse.json()
      
      // Update progress to completion
      await supabaseClient.rpc('update_job_progress', {
        job_id_param: job.job_id,
        progress_param: 100,
        current_step_param: `Completed ${job.job_type}`
      })

      // Mark job as completed
      await supabaseClient.rpc('complete_job', {
        job_id_param: job.job_id,
        result_data: result
      })

      // Record completion metrics
      const processingTime = Date.now() - startTime
      await supabaseClient.rpc('record_queue_metric', {
        metric_name_param: 'job_completed',
        metric_value_param: 1,
        metric_type_param: 'counter',
        job_type_param: job.job_type,
        priority_param: job.priority,
        worker_id_param: WORKER_ID
      })

      await supabaseClient.rpc('record_queue_metric', {
        metric_name_param: 'job_processing_time',
        metric_value_param: processingTime,
        metric_type_param: 'histogram',
        job_type_param: job.job_type,
        priority_param: job.priority,
        worker_id_param: WORKER_ID
      })

      console.log(`Successfully completed ${job.job_type} for call ${job.call_id} in ${processingTime}ms`)

      return {
        jobId: job.job_id,
        callId: job.call_id,
        jobType: job.job_type,
        status: 'completed',
        processingTime
      }

    } else {
      const errorText = await processingResponse.text()
      console.error(`Processing failed for ${job.job_type}:`, errorText)

      // Mark job as failed (will handle retry logic)
      await supabaseClient.rpc('fail_job', {
        job_id_param: job.job_id,
        error_message_param: `Processing failed: ${errorText}`,
        error_details_param: { 
          status: processingResponse.status,
          statusText: processingResponse.statusText,
          response: errorText
        },
        should_retry: true
      })

      // Record failure metric
      await supabaseClient.rpc('record_queue_metric', {
        metric_name_param: 'job_failed',
        metric_value_param: 1,
        metric_type_param: 'counter',
        job_type_param: job.job_type,
        priority_param: job.priority,
        worker_id_param: WORKER_ID
      })

      return {
        jobId: job.job_id,
        callId: job.call_id,
        jobType: job.job_type,
        status: 'failed',
        error: errorText
      }
    }

  } catch (error) {
    console.error(`Error processing job ${job.job_id}:`, error)

    // Mark job as failed
    await supabaseClient.rpc('fail_job', {
      job_id_param: job.job_id,
      error_message_param: `Processing error: ${error.message}`,
      error_details_param: { 
        error: error.message,
        stack: error.stack
      },
      should_retry: true
    })

    // Record error metric
    await supabaseClient.rpc('record_queue_metric', {
      metric_name_param: 'job_error',
      metric_value_param: 1,
      metric_type_param: 'counter',
      job_type_param: job.job_type,
      priority_param: job.priority,
      worker_id_param: WORKER_ID
    })

    return {
      jobId: job.job_id,
      callId: job.call_id,
      jobType: job.job_type,
      status: 'error',
      error: error.message
    }
  }
}
      try {
        console.log(`Processing queue item ${item.id}: ${item.processing_step} for call ${item.call_id}`)

        // Update status to processing
        await supabaseClient
          .from('processing_queue')
          .update({ 
            status: 'processing',
            attempts: item.attempts + 1,
            started_at: new Date().toISOString()
          })
          .eq('id', item.id)

        // Call the appropriate processing function
        const functionName = PROCESSING_FUNCTIONS[item.processing_step]
        const functionUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/${functionName}`

        const processingResponse = await fetch(functionUrl, {
          method: 'POST',
          headers: {
            'Authorization': req.headers.get('Authorization') || '',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            callId: item.call_id
          })
        })

        if (processingResponse.ok) {
          // Processing succeeded
          await supabaseClient
            .from('processing_queue')
            .update({ 
              status: 'completed',
              completed_at: new Date().toISOString()
            })
            .eq('id', item.id)

          results.push({
            queueId: item.id,
            callId: item.call_id,
            step: item.processing_step,
            status: 'completed'
          })

          console.log(`Successfully processed ${item.processing_step} for call ${item.call_id}`)

        } else {
          // Processing failed
          const errorText = await processingResponse.text()
          console.error(`Processing failed for ${item.processing_step}:`, errorText)

          // Check if we should retry or mark as failed
          if (item.attempts + 1 >= item.max_attempts) {
            await supabaseClient
              .from('processing_queue')
              .update({ 
                status: 'failed',
                error_message: `Processing failed after ${item.max_attempts} attempts: ${errorText}`,
                completed_at: new Date().toISOString()
              })
              .eq('id', item.id)

            results.push({
              queueId: item.id,
              callId: item.call_id,
              step: item.processing_step,
              status: 'failed',
              error: errorText
            })
          } else {
            // Reset to pending for retry
            await supabaseClient
              .from('processing_queue')
              .update({ 
                status: 'pending',
                error_message: `Attempt ${item.attempts + 1} failed: ${errorText}`
              })
              .eq('id', item.id)

            results.push({
              queueId: item.id,
              callId: item.call_id,
              step: item.processing_step,
              status: 'retry_scheduled',
              attempt: item.attempts + 1
            })
          }
        }

      } catch (error) {
        console.error(`Error processing queue item ${item.id}:`, error)

        // Mark as failed or schedule retry
        if (item.attempts + 1 >= item.max_attempts) {
          await supabaseClient
            .from('processing_queue')
            .update({ 
              status: 'failed',
              error_message: `Processing error after ${item.max_attempts} attempts: ${error.message}`,
              completed_at: new Date().toISOString()
            })
            .eq('id', item.id)
        } else {
          await supabaseClient
            .from('processing_queue')
            .update({ 
              status: 'pending',
              error_message: `Attempt ${item.attempts + 1} error: ${error.message}`
            })
            .eq('id', item.id)
        }

        results.push({
          queueId: item.id,
          callId: item.call_id,
          step: item.processing_step,
          status: 'error',
          error: error.message
        })
      }
    }

    // Return processing results
    return new Response(
      JSON.stringify({
        message: 'Queue processing completed',
        processed: results.length,
        results
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Queue processor error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Queue processor failed',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

// Helper function to get queue statistics
async function getQueueStats(supabaseClient: any) {
  const { data: stats } = await supabaseClient
    .from('processing_queue')
    .select('status, processing_step')

  const summary = {
    pending: 0,
    processing: 0,
    completed: 0,
    failed: 0,
    by_step: {
      transcription: { pending: 0, processing: 0, completed: 0, failed: 0 },
      audio_analysis: { pending: 0, processing: 0, completed: 0, failed: 0 },
      ai_analysis: { pending: 0, processing: 0, completed: 0, failed: 0 },
      recommendations: { pending: 0, processing: 0, completed: 0, failed: 0 }
    }
  }

  if (stats) {
    for (const item of stats) {
      summary[item.status as keyof typeof summary]++
      if (summary.by_step[item.processing_step as keyof typeof summary.by_step]) {
        summary.by_step[item.processing_step as keyof typeof summary.by_step][item.status as keyof typeof summary.by_step.transcription]++
      }
    }
  }

  return summary
}