import { describe, it, expect, vi, beforeEach } from 'vitest'
import { recommendationsService } from '../recommendationsService'

// Mock Supabase
const mockSupabase = {
  functions: {
    invoke: vi.fn()
  },
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        single: vi.fn(),
        limit: vi.fn(),
        order: vi.fn(() => ({
          limit: vi.fn()
        }))
      })),
      gte: vi.fn(() => ({
        eq: vi.fn(() => ({}))
      }))
    })),
    update: vi.fn(() => ({
      eq: vi.fn()
    })),
    upsert: vi.fn()
  }))
}

vi.mock('@/lib/supabase', () => ({
  supabase: mockSupabase
}))

describe('RecommendationsService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('generateRecommendations', () => {
    it('should generate recommendations for a call', async () => {
      const mockResponse = {
        success: true,
        callId: 'call-123',
        recommendations: [
          {
            id: 'rec-1',
            title: 'Improve Opening',
            description: 'Your opening could be more engaging',
            priority: 'high',
            category: 'technique',
            specific_example: 'Hello, I am calling from...',
            suggested_improvement: 'Try asking permission first',
            impact_score: 0.8,
            actionable_steps: ['Ask for permission', 'Use customer name'],
            related_timestamp: 15
          }
        ],
        summary: {
          total_recommendations: 1,
          high_priority: 1,
          medium_priority: 0,
          low_priority: 0,
          categories: ['technique'],
          avg_impact_score: 0.8
        }
      }

      mockSupabase.functions.invoke.mockResolvedValue({
        data: mockResponse,
        error: null
      })

      const result = await recommendationsService.generateRecommendations({
        callId: 'call-123'
      })

      expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('generate-recommendations', {
        body: { callId: 'call-123' }
      })
      expect(result).toEqual(mockResponse)
    })

    it('should handle errors when generating recommendations', async () => {
      mockSupabase.functions.invoke.mockResolvedValue({
        data: null,
        error: { message: 'Function failed' }
      })

      await expect(
        recommendationsService.generateRecommendations({ callId: 'call-123' })
      ).rejects.toThrow('Failed to generate recommendations: Function failed')
    })
  })

  describe('getCallRecommendations', () => {
    it('should fetch existing recommendations for a call', async () => {
      const mockRecommendations = {
        id: 'rec-123',
        call_id: 'call-123',
        analysis_id: 'analysis-123',
        recommendations: [
          {
            id: 'rec-1',
            title: 'Test Recommendation',
            priority: 'high',
            category: 'technique'
          }
        ],
        created_at: '2024-01-01T00:00:00Z'
      }

      const mockSelect = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: mockRecommendations,
            error: null
          })
        })
      })

      mockSupabase.from.mockReturnValue({
        select: mockSelect
      })

      const result = await recommendationsService.getCallRecommendations('call-123')

      expect(mockSupabase.from).toHaveBeenCalledWith('call_recommendations')
      expect(mockSelect).toHaveBeenCalledWith('*')
      expect(result).toEqual(mockRecommendations)
    })

    it('should return null when no recommendations found', async () => {
      const mockSelect = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: null,
            error: { code: 'PGRST116' } // No rows found
          })
        })
      })

      mockSupabase.from.mockReturnValue({
        select: mockSelect
      })

      const result = await recommendationsService.getCallRecommendations('call-123')

      expect(result).toBeNull()
    })
  })

  describe('markRecommendationCompleted', () => {
    it('should mark a recommendation as completed', async () => {
      const mockRecommendations = {
        recommendations: [
          {
            id: 'rec-1',
            title: 'Test Recommendation',
            completed: false
          },
          {
            id: 'rec-2', 
            title: 'Another Recommendation',
            completed: false
          }
        ]
      }

      // Mock getCallRecommendations
      const mockSelect = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: mockRecommendations,
            error: null
          })
        })
      })

      const mockUpdate = vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({
          error: null
        })
      })

      mockSupabase.from.mockReturnValue({
        select: mockSelect,
        update: mockUpdate
      })

      await recommendationsService.markRecommendationCompleted('call-123', 'rec-1')

      expect(mockUpdate).toHaveBeenCalledWith({
        recommendations: expect.arrayContaining([
          expect.objectContaining({
            id: 'rec-1',
            completed: true,
            completed_at: expect.any(String)
          }),
          expect.objectContaining({
            id: 'rec-2',
            completed: false
          })
        ])
      })
    })
  })

  describe('hasRecommendations', () => {
    it('should return true when recommendations exist', async () => {
      const mockSelect = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: { id: 'rec-123' },
            error: null
          })
        })
      })

      mockSupabase.from.mockReturnValue({
        select: mockSelect
      })

      const result = await recommendationsService.hasRecommendations('call-123')

      expect(result).toBe(true)
    })

    it('should return false when no recommendations exist', async () => {
      const mockSelect = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({
            data: null,
            error: { code: 'PGRST116' }
          })
        })
      })

      mockSupabase.from.mockReturnValue({
        select: mockSelect
      })

      const result = await recommendationsService.hasRecommendations('call-123')

      expect(result).toBe(false)
    })
  })

  describe('getRecommendationStats', () => {
    it('should calculate recommendation statistics', async () => {
      const mockData = [
        {
          recommendations: [
            {
              priority: 'high',
              category: 'technique',
              impact_score: 0.8,
              completed: true
            },
            {
              priority: 'medium',
              category: 'objection_handling',
              impact_score: 0.6,
              completed: false
            }
          ]
        }
      ]

      const mockSelect = vi.fn().mockReturnValue({
        gte: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            data: mockData,
            error: null
          })
        })
      })

      mockSupabase.from.mockReturnValue({
        select: mockSelect
      })

      const result = await recommendationsService.getRecommendationStats('user-123', 30)

      expect(result).toEqual({
        totalRecommendations: 2,
        averageImpactScore: 0.7,
        priorityDistribution: { high: 1, medium: 1, low: 0 },
        categoryDistribution: { technique: 1, objection_handling: 1 },
        completionRate: 0.5
      })
    })
  })
})