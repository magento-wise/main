import { describe, it, expect, vi, beforeEach } from 'vitest'
import { processingOrchestrator } from '../processingOrchestrator'
import { supabase } from '@/lib/supabase'

// Mock Supabase
vi.mock('@/lib/supabase', () => ({
  supabase: {
    functions: {
      invoke: vi.fn()
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn()
        }))
      })),
      upsert: vi.fn(),
      update: vi.fn(() => ({
        eq: vi.fn()
      })),
      insert: vi.fn()
    }))
  }
}))

describe('ProcessingOrchestrator', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('startProcessing', () => {
    it('should start processing pipeline successfully', async () => {
      const mockResponse = {
        success: true,
        callId: 'test-call-id',
        pipeline: {
          callId: 'test-call-id',
          status: 'processing',
          currentStep: 1,
          totalSteps: 5,
          steps: [],
          startTime: new Date().toISOString()
        }
      }

      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: mockResponse,
        error: null
      })

      const result = await processingOrchestrator.startProcessing(
        'test-call-id',
        'https://example.com/audio.mp3',
        { source: 'test' }
      )

      expect(result.success).toBe(true)
      expect(result.callId).toBe('test-call-id')
      expect(supabase.functions.invoke).toHaveBeenCalledWith('orchestrate-processing', {
        body: {
          action: 'start',
          callId: 'test-call-id',
          audioUrl: 'https://example.com/audio.mp3',
          metadata: { source: 'test' }
        }
      })
    })

    it('should handle processing start failure', async () => {
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: null,
        error: { message: 'Processing failed to start' }
      })

      const result = await processingOrchestrator.startProcessing(
        'test-call-id',
        'https://example.com/audio.mp3'
      )

      expect(result.success).toBe(false)
      expect(result.error).toContain('Processing orchestration failed')
    })
  })

  describe('getProcessingStatus', () => {
    it('should get processing status successfully', async () => {
      const mockPipeline = {
        callId: 'test-call-id',
        status: 'processing',
        currentStep: 2,
        totalSteps: 5,
        steps: [
          { id: 'webhook', status: 'completed' },
          { id: 'stt', status: 'processing' }
        ]
      }

      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: {
          success: true,
          pipeline: mockPipeline
        },
        error: null
      })

      const result = await processingOrchestrator.getProcessingStatus('test-call-id')

      expect(result.success).toBe(true)
      expect(result.pipeline.status).toBe('processing')
      expect(result.pipeline.currentStep).toBe(2)
    })
  })

  describe('retryProcessing', () => {
    it('should retry processing successfully', async () => {
      const mockResponse = {
        success: true,
        callId: 'test-call-id',
        pipeline: {
          callId: 'test-call-id',
          status: 'pending',
          currentStep: 0,
          totalSteps: 5
        }
      }

      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: mockResponse,
        error: null
      })

      const result = await processingOrchestrator.retryProcessing('test-call-id')

      expect(result.success).toBe(true)
      expect(supabase.functions.invoke).toHaveBeenCalledWith('orchestrate-processing', {
        body: {
          action: 'retry',
          callId: 'test-call-id'
        }
      })
    })
  })

  describe('getProcessingStats', () => {
    it('should get processing statistics successfully', async () => {
      const mockStats = {
        total: 100,
        pending: 5,
        processing: 10,
        completed: 80,
        failed: 5,
        averageProcessingTime: 120,
        successRate: 0.8
      }

      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { stats: mockStats },
        error: null
      })

      const result = await processingOrchestrator.getProcessingStats()

      expect(result.total).toBe(100)
      expect(result.successRate).toBe(0.8)
      expect(result.averageProcessingTime).toBe(120)
    })
  })

  describe('cancelProcessing', () => {
    it('should cancel processing successfully', async () => {
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: { success: true },
        error: null
      })

      await processingOrchestrator.cancelProcessing('test-call-id')

      expect(supabase.functions.invoke).toHaveBeenCalledWith('orchestrate-processing', {
        body: {
          action: 'cancel',
          callId: 'test-call-id'
        }
      })
    })
  })
})