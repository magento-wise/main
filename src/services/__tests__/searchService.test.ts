import { describe, it, expect, vi, beforeEach } from 'vitest'
import { searchService } from '../searchService'

// Mock Supabase
const mockSupabase = {
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        single: vi.fn(),
        order: vi.fn(() => ({
          limit: vi.fn()
        }))
      })),
      gte: vi.fn(() => ({
        lte: vi.fn(() => ({
          in: vi.fn(() => ({
            order: vi.fn(() => ({
              range: vi.fn()
            }))
          }))
        }))
      })),
      in: vi.fn(() => ({
        order: vi.fn(() => ({
          range: vi.fn()
        }))
      })),
      order: vi.fn(() => ({
        range: vi.fn()
      })),
      range: vi.fn()
    })),
    insert: vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn()
      }))
    })),
    update: vi.fn(() => ({
      eq: vi.fn()
    })),
    delete: vi.fn(() => ({
      eq: vi.fn()
    }))
  })),
  auth: {
    getUser: vi.fn()
  },
  raw: vi.fn()
}

vi.mock('@/lib/supabase', () => ({
  supabase: mockSupabase
}))

describe('SearchService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('search', () => {
    it('should perform basic search with query', async () => {
      const mockData = [
        {
          id: 'call-1',
          sales_person_id: 'user-1',
          customer_info: { caller_number: '+1234567890' },
          duration_seconds: 1800,
          created_at: '2024-01-01T00:00:00Z',
          status: 'completed',
          call_analyses: [{
            overall_score: 8,
            customer_sentiment: { overall_sentiment: 'positive' },
            sales_techniques: [{ technique: 'SPIN Selling' }]
          }],
          call_transcriptions: [{
            transcription_text: 'Hello, this is a test call about our product.',
            speakers: []
          }]
        }
      ]

      const mockQuery = {
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockResolvedValue({
          data: mockData,
          error: null,
          count: 1
        })
      }

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue(mockQuery)
      })

      const result = await searchService.search({
        query: 'test call',
        page: 1,
        limit: 20
      })

      expect(result.results).toHaveLength(1)
      expect(result.total).toBe(1)
      expect(result.page).toBe(1)
      expect(result.totalPages).toBe(1)
      expect(result.results[0].id).toBe('call-1')
    })

    it('should apply date filters correctly', async () => {
      const mockQuery = {
        gte: vi.fn().mockReturnThis(),
        lte: vi.fn().mockReturnThis(),
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockResolvedValue({
          data: [],
          error: null,
          count: 0
        })
      }

      const mockSelect = vi.fn().mockReturnValue(mockQuery)
      mockSupabase.from.mockReturnValue({ select: mockSelect })

      await searchService.search({
        dateFrom: '2024-01-01',
        dateTo: '2024-01-31',
        dateRange: 'custom'
      })

      expect(mockQuery.gte).toHaveBeenCalledWith('created_at', '2024-01-01')
      expect(mockQuery.lte).toHaveBeenCalledWith('created_at', '2024-01-31')
    })

    it('should apply score filters in post-processing', async () => {
      const mockData = [
        {
          id: 'call-1',
          call_analyses: [{ overall_score: 9 }]
        },
        {
          id: 'call-2', 
          call_analyses: [{ overall_score: 4 }]
        },
        {
          id: 'call-3',
          call_analyses: [{ overall_score: 7 }]
        }
      ]

      const mockQuery = {
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockResolvedValue({
          data: mockData,
          error: null,
          count: 3
        })
      }

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue(mockQuery)
      })

      const result = await searchService.search({
        minScore: 6,
        maxScore: 8
      })

      // Should only return call-3 (score 7)
      expect(result.results).toHaveLength(1)
      expect(result.results[0].id).toBe('call-3')
    })

    it('should highlight search terms in results', async () => {
      const mockData = [
        {
          id: 'call-1',
          call_transcriptions: [{
            transcription_text: 'We discussed the price objection and how to handle it effectively.'
          }]
        }
      ]

      const mockQuery = {
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockResolvedValue({
          data: mockData,
          error: null,
          count: 1
        })
      }

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue(mockQuery)
      })

      const result = await searchService.search({
        query: 'price objection'
      })

      expect(result.results[0].highlights).toBeDefined()
      expect(result.results[0].highlights?.length).toBeGreaterThan(0)
      expect(result.results[0].highlights?.[0].field).toBe('transcription')
    })

    it('should handle search errors gracefully', async () => {
      const mockQuery = {
        order: vi.fn().mockReturnThis(),
        range: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Database error' }
        })
      }

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue(mockQuery)
      })

      await expect(searchService.search({ query: 'test' })).rejects.toThrow()
    })
  })

  describe('saveSearch', () => {
    it('should save a search successfully', async () => {
      const mockUser = { user: { id: 'user-123' } }
      mockSupabase.auth.getUser.mockResolvedValue({ data: mockUser })

      const mockSavedSearch = {
        id: 'search-123',
        name: 'My Search',
        filters: { query: 'test' },
        user_id: 'user-123'
      }

      mockSupabase.from.mockReturnValue({
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: mockSavedSearch,
              error: null
            })
          })
        })
      })

      const result = await searchService.saveSearch('My Search', { query: 'test' })

      expect(result.id).toBe('search-123')
      expect(result.name).toBe('My Search')
    })

    it('should throw error when user not authenticated', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: null } })

      await expect(
        searchService.saveSearch('My Search', { query: 'test' })
      ).rejects.toThrow('User not authenticated')
    })
  })

  describe('getSavedSearches', () => {
    it('should fetch saved searches for authenticated user', async () => {
      const mockUser = { user: { id: 'user-123' } }
      mockSupabase.auth.getUser.mockResolvedValue({ data: mockUser })

      const mockSavedSearches = [
        {
          id: 'search-1',
          name: 'Search 1',
          filters: { query: 'test1' }
        },
        {
          id: 'search-2',
          name: 'Search 2', 
          filters: { query: 'test2' }
        }
      ]

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockReturnValue({
              order: vi.fn().mockResolvedValue({
                data: mockSavedSearches,
                error: null
              })
            })
          })
        })
      })

      const result = await searchService.getSavedSearches()

      expect(result).toHaveLength(2)
      expect(result[0].name).toBe('Search 1')
    })
  })

  describe('updateSearchUsage', () => {
    it('should update usage statistics', async () => {
      const mockUpdate = vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null })
      })

      mockSupabase.from.mockReturnValue({
        update: mockUpdate
      })

      await searchService.updateSearchUsage('search-123')

      expect(mockUpdate).toHaveBeenCalledWith({
        usage_count: mockSupabase.raw('usage_count + 1'),
        last_used_at: expect.any(String)
      })
    })
  })

  describe('deleteSavedSearch', () => {
    it('should delete a saved search', async () => {
      const mockDelete = vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null })
      })

      mockSupabase.from.mockReturnValue({
        delete: mockDelete
      })

      await searchService.deleteSavedSearch('search-123')

      expect(mockDelete).toHaveBeenCalled()
    })
  })

  describe('toggleSearchFavorite', () => {
    it('should toggle favorite status', async () => {
      // Mock getting current status
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: { is_favorite: false },
              error: null
            })
          })
        })
      })

      // Mock updating status
      mockSupabase.from.mockReturnValueOnce({
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ error: null })
        })
      })

      await searchService.toggleSearchFavorite('search-123')

      expect(mockSupabase.from).toHaveBeenCalledTimes(2)
    })
  })

  describe('date range calculations', () => {
    it('should calculate correct date ranges for presets', () => {
      const service = searchService as any
      
      const todayRange = service.getDateRange('today')
      expect(todayRange.from).toBeDefined()
      expect(todayRange.to).toBeUndefined()

      const weekRange = service.getDateRange('last_7_days')
      expect(weekRange.from).toBeDefined()
      expect(new Date(weekRange.from)).toBeLessThan(new Date())

      const monthRange = service.getDateRange('last_30_days')
      expect(monthRange.from).toBeDefined()
      expect(new Date(monthRange.from)).toBeLessThan(new Date())
    })
  })

  describe('score range validation', () => {
    it('should correctly validate score ranges', () => {
      const service = searchService as any

      expect(service.isScoreInRange(9, 'excellent')).toBe(true)
      expect(service.isScoreInRange(7, 'excellent')).toBe(false)
      expect(service.isScoreInRange(7, 'good')).toBe(true)
      expect(service.isScoreInRange(5, 'good')).toBe(false)
      expect(service.isScoreInRange(5, 'average')).toBe(true)
      expect(service.isScoreInRange(3, 'needs_improvement')).toBe(true)
    })
  })

  describe('text highlighting', () => {
    it('should find matches in text', () => {
      const service = searchService as any
      const matches = service.findMatches(
        'This is a test about price objections and how to handle them',
        ['price', 'objection']
      )

      expect(matches.length).toBeGreaterThan(0)
      expect(matches[0]).toContain('price')
    })

    it('should handle empty search terms', () => {
      const service = searchService as any
      const matches = service.findMatches('Some text', [])

      expect(matches).toHaveLength(0)
    })
  })
})