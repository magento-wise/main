import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reportsService } from '../reportsService'

// Mock Supabase
const mockSupabase = {
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        single: vi.fn(),
        gte: vi.fn(() => ({
          lte: vi.fn(() => ({}))
        }))
      })),
      gte: vi.fn(() => ({
        lte: vi.fn(() => ({}))
      })),
      lte: vi.fn(() => ({}))
    })),
    insert: vi.fn(() => ({
      select: vi.fn(() => ({
        single: vi.fn()
      }))
    })),
    order: vi.fn(() => ({}))
  })),
  auth: {
    getUser: vi.fn()
  }
}

vi.mock('@/lib/supabase', () => ({
  supabase: mockSupabase
}))

describe('ReportsService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('generateSalespersonReport', () => {
    it('should generate a salesperson report with metrics', async () => {
      // Mock user data
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        raw_user_meta_data: { full_name: 'John Doe' }
      }

      // Mock calls data
      const mockCalls = [
        {
          id: 'call-1',
          created_at: '2024-01-01T00:00:00Z',
          duration_seconds: 1800,
          customer_info: { caller_number: '+1234567890' },
          status: 'completed',
          sales_person_id: 'user-123',
          call_analyses: [{
            overall_score: 8,
            customer_sentiment: { overall_sentiment: 'positive' },
            sales_techniques: [{ technique: 'SPIN Selling' }],
            objection_handling: [{ objection_type: 'Price Objection' }]
          }],
          call_recommendations: [{
            recommendations: [{ id: 'rec-1', title: 'Test Recommendation' }]
          }]
        }
      ]

      // Setup mocks
      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: mockUser,
              error: null
            })
          })
        })
      })

      mockSupabase.from.mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            gte: vi.fn().mockReturnValue({
              lte: vi.fn().mockResolvedValue({
                data: mockCalls,
                error: null
              })
            })
          })
        })
      })

      const result = await reportsService.generateSalespersonReport('user-123', {
        dateFrom: '2024-01-01',
        dateTo: '2024-01-31'
      })

      expect(result.salesperson.id).toBe('user-123')
      expect(result.salesperson.name).toBe('John Doe')
      expect(result.calls).toHaveLength(1)
      expect(result.metrics.totalCalls).toBe(1)
      expect(result.metrics.avgScore).toBe(8)
    })

    it('should handle errors when generating salesperson report', async () => {
      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: null,
              error: { message: 'User not found' }
            })
          })
        })
      })

      await expect(
        reportsService.generateSalespersonReport('invalid-user', {})
      ).rejects.toThrow()
    })
  })

  describe('generateTeamReport', () => {
    it('should generate a team report with multiple salespeople', async () => {
      const mockUsers = [
        { id: 'user-1', email: 'user1@example.com', raw_user_meta_data: { full_name: 'User 1' } },
        { id: 'user-2', email: 'user2@example.com', raw_user_meta_data: { full_name: 'User 2' } }
      ]

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockResolvedValue({
          data: mockUsers,
          error: null
        })
      })

      // Mock individual report generation
      const mockGenerateSalespersonReport = vi.spyOn(reportsService, 'generateSalespersonReport')
      mockGenerateSalespersonReport.mockResolvedValue({
        salesperson: { id: 'user-1', name: 'User 1', email: 'user1@example.com' },
        metrics: {
          totalCalls: 5,
          avgScore: 7.5,
          avgDuration: 1800,
          completionRate: 0.8,
          sentimentDistribution: { positive: 0.6, neutral: 0.3, negative: 0.1 },
          topTechniques: [],
          commonObjections: []
        },
        calls: [],
        trends: { scoreImprovement: 0.5, callVolumeChange: 2, topImprovementAreas: [] }
      })

      const result = await reportsService.generateTeamReport({
        dateFrom: '2024-01-01',
        dateTo: '2024-01-31'
      })

      expect(result.individualReports).toHaveLength(2)
      expect(result.rankings).toHaveLength(2)
      expect(result.insights).toBeDefined()
      expect(result.teamMetrics).toBeDefined()

      mockGenerateSalespersonReport.mockRestore()
    })
  })

  describe('exportReport', () => {
    it('should export report to CSV format', async () => {
      const mockReport = {
        calls: [
          {
            id: 'call-1',
            created_at: '2024-01-01T00:00:00Z',
            duration_seconds: 1800,
            overall_score: 8,
            customer_sentiment: 'positive',
            sales_techniques: ['SPIN Selling'],
            objection_types: ['Price Objection']
          }
        ]
      }

      const result = await reportsService.exportReport(mockReport, {
        format: 'csv'
      })

      expect(result).toBeInstanceOf(Blob)
      expect(result.type).toBe('text/csv')
    })

    it('should export report to JSON format', async () => {
      const mockReport = { test: 'data' }

      const result = await reportsService.exportReport(mockReport, {
        format: 'json'
      })

      expect(result).toBeInstanceOf(Blob)
      expect(result.type).toBe('application/json')
    })

    it('should throw error for unsupported format', async () => {
      const mockReport = { test: 'data' }

      await expect(
        reportsService.exportReport(mockReport, {
          format: 'unsupported' as any
        })
      ).rejects.toThrow('Unsupported export format: unsupported')
    })
  })

  describe('scheduleReport', () => {
    it('should schedule a recurring report', async () => {
      const mockUser = { user: { id: 'user-123' } }
      mockSupabase.auth.getUser.mockResolvedValue({ data: mockUser })

      const mockScheduledReport = {
        id: 'schedule-123',
        name: 'Weekly Report',
        type: 'team',
        frequency: 'weekly'
      }

      mockSupabase.from.mockReturnValue({
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: mockScheduledReport,
              error: null
            })
          })
        })
      })

      const result = await reportsService.scheduleReport({
        type: 'team',
        filters: { dateFrom: '2024-01-01' },
        exportOptions: { format: 'pdf' },
        recipients: ['test@example.com'],
        frequency: 'weekly',
        name: 'Weekly Report'
      })

      expect(result).toBe('schedule-123')
    })

    it('should throw error when user not authenticated', async () => {
      mockSupabase.auth.getUser.mockResolvedValue({ data: { user: null } })

      await expect(
        reportsService.scheduleReport({
          type: 'team',
          filters: {},
          exportOptions: { format: 'pdf' },
          recipients: ['test@example.com'],
          frequency: 'weekly',
          name: 'Test Report'
        })
      ).rejects.toThrow('User not authenticated')
    })
  })

  describe('getScheduledReports', () => {
    it('should fetch scheduled reports for authenticated user', async () => {
      const mockUser = { user: { id: 'user-123' } }
      mockSupabase.auth.getUser.mockResolvedValue({ data: mockUser })

      const mockScheduledReports = [
        {
          id: 'schedule-1',
          name: 'Daily Report',
          type: 'salesperson',
          frequency: 'daily',
          next_run_at: '2024-01-02T00:00:00Z',
          is_active: true,
          created_at: '2024-01-01T00:00:00Z'
        }
      ]

      mockSupabase.from.mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: mockScheduledReports,
              error: null
            })
          })
        })
      })

      const result = await reportsService.getScheduledReports()

      expect(result).toHaveLength(1)
      expect(result[0].name).toBe('Daily Report')
    })
  })

  describe('getReportTemplates', () => {
    it('should return available report templates', () => {
      const templates = reportsService.getReportTemplates()

      expect(templates).toHaveLength(3)
      expect(templates[0].id).toBe('standard')
      expect(templates[1].id).toBe('executive')
      expect(templates[2].id).toBe('detailed')
    })
  })

  describe('calculateMetrics', () => {
    it('should calculate metrics correctly from call data', () => {
      const service = reportsService as any
      const mockCalls = [
        {
          id: 'call-1',
          overall_score: 8,
          duration_seconds: 1800,
          status: 'completed',
          customer_sentiment: 'positive',
          sales_techniques: ['SPIN Selling', 'Active Listening'],
          objection_types: ['Price Objection']
        },
        {
          id: 'call-2',
          overall_score: 6,
          duration_seconds: 1200,
          status: 'completed',
          customer_sentiment: 'neutral',
          sales_techniques: ['SPIN Selling'],
          objection_types: ['Time Objection']
        }
      ]

      const metrics = service.calculateMetrics(mockCalls)

      expect(metrics.totalCalls).toBe(2)
      expect(metrics.avgScore).toBe(7) // (8 + 6) / 2
      expect(metrics.avgDuration).toBe(1500) // (1800 + 1200) / 2
      expect(metrics.completionRate).toBe(1) // Both completed
      expect(metrics.topTechniques).toHaveLength(2)
      expect(metrics.topTechniques[0].technique).toBe('SPIN Selling')
      expect(metrics.topTechniques[0].count).toBe(2)
    })

    it('should handle empty call data', () => {
      const service = reportsService as any
      const metrics = service.calculateMetrics([])

      expect(metrics.totalCalls).toBe(0)
      expect(metrics.avgScore).toBe(0)
      expect(metrics.avgDuration).toBe(0)
      expect(metrics.completionRate).toBe(0)
      expect(metrics.topTechniques).toHaveLength(0)
      expect(metrics.commonObjections).toHaveLength(0)
    })
  })

  describe('generateTeamInsights', () => {
    it('should generate meaningful insights from team data', () => {
      const service = reportsService as any
      const mockReports = [
        {
          salesperson: { name: 'John Doe' },
          metrics: { avgScore: 8.5, totalCalls: 10 }
        },
        {
          salesperson: { name: 'Jane Smith' },
          metrics: { avgScore: 7.2, totalCalls: 8 }
        }
      ]

      const mockTeamMetrics = {
        avgScore: 7.8,
        topTechniques: [{ technique: 'SPIN Selling', count: 15 }],
        sentimentDistribution: { positive: 0.7, neutral: 0.2, negative: 0.1 }
      }

      const insights = service.generateTeamInsights(mockReports, mockTeamMetrics)

      expect(insights).toContain('John Doe is the top performer with an average score of 8.5')
      expect(insights).toContain('Team is performing well with an average score of 7.8')
      expect(insights).toContain('Most used technique: SPIN Selling (used in 15 calls)')
      expect(insights).toContain('Strong customer satisfaction with 70% positive sentiment')
    })
  })
})