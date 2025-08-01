import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ProcessingStep {
  id: string
  name: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  startTime?: string
  endTime?: string
  error?: string
  progress?: number
  metadata?: any
}

interface ProcessingPipeline {
  callId: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  currentStep: number
  totalSteps: number
  steps: ProcessingStep[]
  startTime: string
  endTime?: string
  error?: string
}

const PROCESSING_STEPS = [
  { id: 'webhook', name: 'File Upload & Validation', function: 'sales-call-webhook' },
  { id: 'stt', name: 'Speech-to-Text Conversion', function: 'process-speech-to-text' },
  { id: 'audio_analysis', name: 'Audio Feature Analysis', function: 'process-audio-analysis' },
  { id: 'ai_analysis', name: 'AI Content Analysis', function: 'analyze-sales-call' },
  { id: 'recommendations', name: 'Generate Recommendations', function: 'generate-recommendations' }
]

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { action, callId, audioUrl, metadata } = await req.json()

    switch (action) {
      case 'start':
        return await startProcessing(supabaseClient, callId, audioUrl, metadata)
      
      case 'status':
        return await getProcessingStatus(supabaseClient, callId)
      
      case 'retry':
        return await retryProcessing(supabaseClient, callId)
      
      case 'cancel':
        return await cancelProcessing(supabaseClient, callId)
      
      case 'monitor':
        return await monitorPipelines(supabaseClient)
      
      case 'stats':
        return await getProcessingStats(supabaseClient)
      
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
    }
  } catch (error) {
    console.error('Error in orchestrate-processing:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

async function startProcessing(supabaseClient: any, callId: string, audioUrl: string, metadata: any = {}) {
  try {
    // Initialize pipeline
    const pipeline = await initializePipeline(supabaseClient, callId)
    
    // Start processing in background (don't await)
    executeProcessingPipeline(supabaseClient, callId, audioUrl, metadata, pipeline)
      .catch(error => console.error('Background processing error:', error))
    
    return new Response(
      JSON.stringify({
        success: true,
        callId,
        pipeline,
        message: 'Processing started'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error starting processing:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}

async function initializePipeline(supabaseClient: any, callId: string): Promise<ProcessingPipeline> {
  const pipeline: ProcessingPipeline = {
    callId,
    status: 'pending',
    currentStep: 0,
    totalSteps: PROCESSING_STEPS.length,
    steps: PROCESSING_STEPS.map(step => ({
      id: step.id,
      name: step.name,
      status: 'pending'
    })),
    startTime: new Date().toISOString()
  }

  // Save pipeline to database
  await savePipeline(supabaseClient, pipeline)
  
  return pipeline
}

async function executeProcessingPipeline(
  supabaseClient: any,
  callId: string, 
  audioUrl: string, 
  metadata: any,
  pipeline: ProcessingPipeline
) {
  try {
    // Update pipeline status to processing
    pipeline.status = 'processing'
    await savePipeline(supabaseClient, pipeline)

    let currentData = { callId, audioUrl, metadata }

    // Execute each step in sequence
    for (let i = 0; i < PROCESSING_STEPS.length; i++) {
      const step = PROCESSING_STEPS[i]
      const pipelineStep = pipeline.steps[i]

      try {
        // Update current step
        pipeline.currentStep = i + 1
        pipelineStep.status = 'processing'
        pipelineStep.startTime = new Date().toISOString()
        await savePipeline(supabaseClient, pipeline)

        // Execute step
        const stepResult = await executeStep(supabaseClient, step, currentData)
        
        // Update step status
        pipelineStep.status = 'completed'
        pipelineStep.endTime = new Date().toISOString()
        pipelineStep.metadata = stepResult.metadata
        
        // Update current data for next step
        currentData = { ...currentData, ...stepResult.data }

        // Update call status in database
        await updateCallStatus(supabaseClient, callId, getCallStatusForStep(step.id))

      } catch (stepError) {
        console.error(`Error in step ${step.id}:`, stepError)
        
        // Mark step as failed
        pipelineStep.status = 'failed'
        pipelineStep.endTime = new Date().toISOString()
        pipelineStep.error = stepError.message
        
        // Mark pipeline as failed
        pipeline.status = 'failed'
        pipeline.error = `Failed at step: ${step.name}`
        pipeline.endTime = new Date().toISOString()
        
        await savePipeline(supabaseClient, pipeline)
        await updateCallStatus(supabaseClient, callId, 'failed')
        
        throw stepError
      }
    }

    // Mark pipeline as completed
    pipeline.status = 'completed'
    pipeline.endTime = new Date().toISOString()
    await savePipeline(supabaseClient, pipeline)
    await updateCallStatus(supabaseClient, callId, 'completed')

  } catch (error) {
    console.error('Error executing processing pipeline:', error)
    
    pipeline.status = 'failed'
    pipeline.error = error.message
    pipeline.endTime = new Date().toISOString()
    
    await savePipeline(supabaseClient, pipeline)
    await updateCallStatus(supabaseClient, callId, 'failed')
  }
}

async function executeStep(supabaseClient: any, step: any, data: any): Promise<{ data: any; metadata: any }> {
  const { callId, audioUrl, metadata } = data

  // Call the appropriate edge function
  const { data: result, error } = await supabaseClient.functions.invoke(step.function, {
    body: {
      callId,
      audioUrl,
      metadata,
      ...data // Include all current data
    }
  })

  if (error) {
    throw new Error(`${step.name} failed: ${error.message}`)
  }

  return {
    data: result.data || result,
    metadata: result.metadata || {}
  }
}

function getCallStatusForStep(stepId: string): string {
  switch (stepId) {
    case 'webhook':
      return 'uploaded'
    case 'stt':
      return 'transcribing'
    case 'audio_analysis':
      return 'analyzing_audio'
    case 'ai_analysis':
      return 'analyzing_content'
    case 'recommendations':
      return 'generating_recommendations'
    default:
      return 'processing'
  }
}

async function updateCallStatus(supabaseClient: any, callId: string, status: string) {
  await supabaseClient
    .from('sales_calls')
    .update({ 
      status,
      processing_status: status,
      updated_at: new Date().toISOString()
    })
    .eq('id', callId)
}

async function savePipeline(supabaseClient: any, pipeline: ProcessingPipeline) {
  await supabaseClient
    .from('processing_pipelines')
    .upsert({
      call_id: pipeline.callId,
      status: pipeline.status,
      current_step: pipeline.currentStep,
      total_steps: pipeline.totalSteps,
      steps: pipeline.steps,
      start_time: pipeline.startTime,
      end_time: pipeline.endTime,
      error: pipeline.error,
      updated_at: new Date().toISOString()
    })
}

async function getProcessingStatus(supabaseClient: any, callId: string) {
  try {
    const { data, error } = await supabaseClient
      .from('processing_pipelines')
      .select('*')
      .eq('call_id', callId)
      .single()

    if (error) {
      throw error
    }

    const pipeline: ProcessingPipeline = {
      callId: data.call_id,
      status: data.status,
      currentStep: data.current_step,
      totalSteps: data.total_steps,
      steps: data.steps,
      startTime: data.start_time,
      endTime: data.end_time,
      error: data.error
    }

    return new Response(
      JSON.stringify({ success: true, pipeline }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { 
        status: 404, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}

async function retryProcessing(supabaseClient: any, callId: string) {
  try {
    // Get call data
    const { data: callData, error: callError } = await supabaseClient
      .from('sales_calls')
      .select('audio_url, metadata')
      .eq('id', callId)
      .single()

    if (callError) {
      throw callError
    }

    // Reset pipeline
    const pipeline = await initializePipeline(supabaseClient, callId)
    
    // Start processing in background
    executeProcessingPipeline(supabaseClient, callId, callData.audio_url, callData.metadata || {}, pipeline)
      .catch(error => console.error('Background retry processing error:', error))

    return new Response(
      JSON.stringify({
        success: true,
        callId,
        pipeline,
        message: 'Processing retry started'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}

async function cancelProcessing(supabaseClient: any, callId: string) {
  try {
    await supabaseClient
      .from('processing_pipelines')
      .update({
        status: 'failed',
        error: 'Cancelled by user',
        end_time: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('call_id', callId)

    await updateCallStatus(supabaseClient, callId, 'cancelled')

    return new Response(
      JSON.stringify({ success: true, message: 'Processing cancelled' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}

async function monitorPipelines(supabaseClient: any) {
  try {
    // Find stuck pipelines (running for more than 30 minutes)
    const { data: stuckPipelines, error } = await supabaseClient
      .rpc('find_stuck_processing_pipelines')

    if (error) {
      throw error
    }

    // Mark stuck pipelines as failed
    for (const pipeline of stuckPipelines) {
      await supabaseClient
        .from('processing_pipelines')
        .update({
          status: 'failed',
          error: 'Processing timeout',
          end_time: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('call_id', pipeline.call_id)

      await updateCallStatus(supabaseClient, pipeline.call_id, 'failed')
    }

    return new Response(
      JSON.stringify({
        success: true,
        stuckPipelines: stuckPipelines.length,
        message: `Monitored pipelines, found ${stuckPipelines.length} stuck pipelines`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}

async function getProcessingStats(supabaseClient: any) {
  try {
    const { data, error } = await supabaseClient
      .rpc('get_processing_statistics')
      .single()

    if (error) {
      throw error
    }

    return new Response(
      JSON.stringify({
        success: true,
        stats: {
          total: parseInt(data.total_pipelines),
          pending: parseInt(data.pending_pipelines),
          processing: parseInt(data.processing_pipelines),
          completed: parseInt(data.completed_pipelines),
          failed: parseInt(data.failed_pipelines),
          averageProcessingTime: parseFloat(data.average_processing_time_seconds),
          successRate: parseFloat(data.success_rate) / 100
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}