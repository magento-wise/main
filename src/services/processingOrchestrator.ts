import { supabase } from '@/lib/supabase'

export interface ProcessingStep {
  id: string
  name: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  startTime?: string
  endTime?: string
  error?: string
  progress?: number
  metadata?: any
}

export interface ProcessingPipeline {
  callId: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  currentStep: number
  totalSteps: number
  steps: ProcessingStep[]
  startTime: string
  endTime?: string
  error?: string
}

export interface ProcessingResult {
  success: boolean
  callId: string
  pipeline: ProcessingPipeline
  error?: string
}

class ProcessingOrchestrator {
  private readonly PROCESSING_STEPS = [
    { id: 'webhook', name: 'File Upload & Validation', function: 'sales-call-webhook' },
    { id: 'stt', name: 'Speech-to-Text Conversion', function: 'process-speech-to-text' },
    { id: 'audio_analysis', name: 'Audio Feature Analysis', function: 'process-audio-analysis' },
    { id: 'ai_analysis', name: 'AI Content Analysis', function: 'analyze-sales-call' },
    { id: 'recommendations', name: 'Generate Recommendations', function: 'generate-recommendations' }
  ]

  /**
   * Start the complete processing pipeline for a call
   */
  async startProcessing(callId: string, audioUrl: string, metadata: any = {}): Promise<ProcessingResult> {
    try {
      // Initialize pipeline
      const pipeline = await this.initializePipeline(callId)
      
      // Start processing
      const result = await this.executeProcessingPipeline(callId, audioUrl, metadata, pipeline)
      
      return result
    } catch (error) {
      console.error('Error starting processing pipeline:', error)
      return {
        success: false,
        callId,
        pipeline: await this.getPipeline(callId) || this.createEmptyPipeline(callId),
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Initialize processing pipeline in database
   */
  private async initializePipeline(callId: string): Promise<ProcessingPipeline> {
    const pipeline: ProcessingPipeline = {
      callId,
      status: 'pending',
      currentStep: 0,
      totalSteps: this.PROCESSING_STEPS.length,
      steps: this.PROCESSING_STEPS.map(step => ({
        id: step.id,
        name: step.name,
        status: 'pending'
      })),
      startTime: new Date().toISOString()
    }

    // Save pipeline to database
    await this.savePipeline(pipeline)
    
    return pipeline
  }

  /**
   * Retry failed pipeline using the orchestrate-processing edge function
   */
  async retryProcessing(callId: string): Promise<ProcessingResult> {
    try {
      const { data, error } = await supabase.functions.invoke('orchestrate-processing', {
        body: {
          action: 'retry',
          callId
        }
      })

      if (error) {
        throw new Error(`Processing retry failed: ${error.message}`)
      }

      return {
        success: data.success,
        callId: data.callId,
        pipeline: data.pipeline,
        error: data.error
      }
    } catch (error) {
      console.error('Error retrying processing:', error)
      return {
        success: false,
        callId,
        pipeline: await this.getPipeline(callId) || this.createEmptyPipeline(callId),
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Cancel processing pipeline using the orchestrate-processing edge function
   */
  async cancelProcessing(callId: string): Promise<void> {
    try {
      const { error } = await supabase.functions.invoke('orchestrate-processing', {
        body: {
          action: 'cancel',
          callId
        }
      })

      if (error) {
        console.error('Error cancelling processing:', error)
      }
    } catch (error) {
      console.error('Error cancelling processing:', error)
    }
  }

  /**
   * Start processing using the orchestrate-processing edge function
   */
  async startProcessing(callId: string, audioUrl: string, metadata: any = {}): Promise<ProcessingResult> {
    try {
      const { data, error } = await supabase.functions.invoke('orchestrate-processing', {
        body: {
          action: 'start',
          callId,
          audioUrl,
          metadata
        }
      })

      if (error) {
        throw new Error(`Processing orchestration failed: ${error.message}`)
      }

      return {
        success: data.success,
        callId: data.callId,
        pipeline: data.pipeline,
        error: data.error
      }
    } catch (error) {
      console.error('Error starting processing pipeline:', error)
      return {
        success: false,
        callId,
        pipeline: await this.getPipeline(callId) || this.createEmptyPipeline(callId),
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Get processing status using the orchestrate-processing edge function
   */
  async getProcessingStatus(callId: string): Promise<ProcessingResult> {
    try {
      const { data, error } = await supabase.functions.invoke('orchestrate-processing', {
        body: {
          action: 'status',
          callId
        }
      })

      if (error) {
        throw new Error(`Failed to get processing status: ${error.message}`)
      }

      return {
        success: data.success,
        callId,
        pipeline: data.pipeline,
        error: data.error
      }
    } catch (error) {
      console.error('Error getting processing status:', error)
      return {
        success: false,
        callId,
        pipeline: await this.getPipeline(callId) || this.createEmptyPipeline(callId),
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Execute a single processing step (deprecated - now handled by orchestrate-processing)
   */
  private async executeStep(step: any, data: any): Promise<{ data: any; metadata: any }> {
    // This method is now deprecated as processing is handled by the orchestrate-processing edge function
    throw new Error('Direct step execution is deprecated. Use orchestrate-processing edge function instead.')
  }



  /**
   * Get call status based on processing step
   */
  private getCallStatusForStep(stepId: string): string {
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

  /**
   * Update call status in database
   */
  private async updateCallStatus(callId: string, status: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('sales_calls')
        .update({ 
          status,
          updated_at: new Date().toISOString()
        })
        .eq('id', callId)

      if (error) {
        console.error('Error updating call status:', error)
      }
    } catch (error) {
      console.error('Error updating call status:', error)
    }
  }

  /**
   * Save pipeline to database
   */
  private async savePipeline(pipeline: ProcessingPipeline): Promise<void> {
    try {
      const { error } = await supabase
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

      if (error) {
        console.error('Error saving pipeline:', error)
      }
    } catch (error) {
      console.error('Error saving pipeline:', error)
    }
  }

  /**
   * Get pipeline from database
   */
  async getPipeline(callId: string): Promise<ProcessingPipeline | null> {
    try {
      const { data, error } = await supabase
        .from('processing_pipelines')
        .select('*')
        .eq('call_id', callId)
        .single()

      if (error || !data) {
        return null
      }

      return {
        callId: data.call_id,
        status: data.status,
        currentStep: data.current_step,
        totalSteps: data.total_steps,
        steps: data.steps,
        startTime: data.start_time,
        endTime: data.end_time,
        error: data.error
      }
    } catch (error) {
      console.error('Error getting pipeline:', error)
      return null
    }
  }

  /**
   * Get all active pipelines
   */
  async getActivePipelines(): Promise<ProcessingPipeline[]> {
    try {
      const { data, error } = await supabase
        .from('processing_pipelines')
        .select('*')
        .in('status', ['pending', 'processing'])
        .order('start_time', { ascending: false })

      if (error) {
        console.error('Error getting active pipelines:', error)
        return []
      }

      return data.map(item => ({
        callId: item.call_id,
        status: item.status,
        currentStep: item.current_step,
        totalSteps: item.total_steps,
        steps: item.steps,
        startTime: item.start_time,
        endTime: item.end_time,
        error: item.error
      }))
    } catch (error) {
      console.error('Error getting active pipelines:', error)
      return []
    }
  }



  /**
   * Get processing statistics using the orchestrate-processing edge function
   */
  async getProcessingStats(): Promise<{
    total: number
    pending: number
    processing: number
    completed: number
    failed: number
    averageProcessingTime: number
    successRate: number
  }> {
    try {
      const { data, error } = await supabase.functions.invoke('orchestrate-processing', {
        body: {
          action: 'stats'
        }
      })

      if (error) {
        console.error('Error getting processing stats:', error)
        return {
          total: 0,
          pending: 0,
          processing: 0,
          completed: 0,
          failed: 0,
          averageProcessingTime: 0,
          successRate: 0
        }
      }

      return data.stats
    } catch (error) {
      console.error('Error getting processing stats:', error)
      return {
        total: 0,
        pending: 0,
        processing: 0,
        completed: 0,
        failed: 0,
        averageProcessingTime: 0,
        successRate: 0
      }
    }
  }

  /**
   * Create empty pipeline for error cases
   */
  private createEmptyPipeline(callId: string): ProcessingPipeline {
    return {
      callId,
      status: 'failed',
      currentStep: 0,
      totalSteps: this.PROCESSING_STEPS.length,
      steps: this.PROCESSING_STEPS.map(step => ({
        id: step.id,
        name: step.name,
        status: 'pending'
      })),
      startTime: new Date().toISOString(),
      error: 'Pipeline not found'
    }
  }

  /**
   * Monitor processing pipelines and handle stuck processes
   */
  async monitorPipelines(): Promise<void> {
    try {
      const activePipelines = await this.getActivePipelines()
      const now = new Date().getTime()
      const TIMEOUT_MINUTES = 30 // 30 minutes timeout

      for (const pipeline of activePipelines) {
        const startTime = new Date(pipeline.startTime).getTime()
        const elapsedMinutes = (now - startTime) / (1000 * 60)

        if (elapsedMinutes > TIMEOUT_MINUTES) {
          console.warn(`Pipeline ${pipeline.callId} has been running for ${elapsedMinutes} minutes, marking as failed`)
          
          pipeline.status = 'failed'
          pipeline.error = 'Processing timeout'
          pipeline.endTime = new Date().toISOString()
          
          await this.savePipeline(pipeline)
          await this.updateCallStatus(pipeline.callId, 'failed')
        }
      }
    } catch (error) {
      console.error('Error monitoring pipelines:', error)
    }
  }
}

export const processingOrchestrator = new ProcessingOrchestrator()
export default processingOrchestrator