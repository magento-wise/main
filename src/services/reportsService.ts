import { supabase } from '@/lib/supabase'

export interface ReportFilters {
  dateFrom?: string
  dateTo?: string
  salespersonIds?: string[]
  organizationId?: string
  includeAnalysis?: boolean
  includeRecommendations?: boolean
  includeTranscriptions?: boolean
}

export interface CallSummary {
  id: string
  created_at: string
  duration_seconds: number
  customer_info: any
  status: string
  sales_person_id: string
  sales_person_name?: string
  overall_score?: number
  customer_sentiment?: string
  sales_techniques?: string[]
  objection_types?: string[]
  recommendations_count?: number
}

export interface PerformanceMetrics {
  totalCalls: number
  avgScore: number
  avgDuration: number
  completionRate: number
  sentimentDistribution: {
    positive: number
    neutral: number
    negative: number
  }
  topTechniques: Array<{
    technique: string
    count: number
    avgEffectiveness: number
  }>
  commonObjections: Array<{
    type: string
    count: number
    resolutionRate: number
  }>
}

export interface SalespersonReport {
  salesperson: {
    id: string
    name: string
    email: string
  }
  metrics: PerformanceMetrics
  calls: CallSummary[]
  trends: {
    scoreImprovement: number
    callVolumeChange: number
    topImprovementAreas: string[]
  }
}

export interface TeamReport {
  period: {
    from: string
    to: string
  }
  teamMetrics: PerformanceMetrics
  individualReports: SalespersonReport[]
  rankings: Array<{
    salesperson: string
    rank: number
    score: number
    improvement: number
  }>
  insights: string[]
}

export type ExportFormat = 'pdf' | 'excel' | 'csv' | 'json'

export interface ExportOptions {
  format: ExportFormat
  includeCharts?: boolean
  includeDetails?: boolean
  template?: 'standard' | 'executive' | 'detailed'
}

class ReportsService {
  /**
   * Generate individual salesperson report
   */
  async generateSalespersonReport(
    salespersonId: string,
    filters: ReportFilters
  ): Promise<SalespersonReport> {
    try {
      // Get salesperson info
      const { data: salesperson, error: userError } = await supabase
        .from('auth.users')
        .select('id, email, raw_user_meta_data')
        .eq('id', salespersonId)
        .single()

      if (userError) throw userError

      // Build query for calls
      let callsQuery = supabase
        .from('sales_calls')
        .select(`
          *,
          call_analyses!left(
            overall_score,
            customer_sentiment,
            sales_techniques,
            objection_handling
          ),
          call_recommendations!left(
            recommendations
          )
        `)
        .eq('sales_person_id', salespersonId)

      // Apply date filters
      if (filters.dateFrom) {
        callsQuery = callsQuery.gte('created_at', filters.dateFrom)
      }
      if (filters.dateTo) {
        callsQuery = callsQuery.lte('created_at', filters.dateTo)
      }

      const { data: calls, error: callsError } = await callsQuery

      if (callsError) throw callsError

      // Process calls data
      const callSummaries: CallSummary[] = calls?.map(call => ({
        id: call.id,
        created_at: call.created_at,
        duration_seconds: call.duration_seconds,
        customer_info: call.customer_info,
        status: call.status,
        sales_person_id: call.sales_person_id,
        sales_person_name: salesperson.raw_user_meta_data?.full_name || salesperson.email,
        overall_score: call.call_analyses?.[0]?.overall_score,
        customer_sentiment: call.call_analyses?.[0]?.customer_sentiment?.overall_sentiment,
        sales_techniques: call.call_analyses?.[0]?.sales_techniques?.map((t: any) => t.technique) || [],
        objection_types: call.call_analyses?.[0]?.objection_handling?.map((o: any) => o.objection_type) || [],
        recommendations_count: call.call_recommendations?.[0]?.recommendations?.length || 0
      })) || []

      // Calculate metrics
      const metrics = this.calculateMetrics(callSummaries)

      // Calculate trends (compare with previous period)
      const trends = await this.calculateTrends(salespersonId, filters)

      return {
        salesperson: {
          id: salesperson.id,
          name: salesperson.raw_user_meta_data?.full_name || salesperson.email,
          email: salesperson.email
        },
        metrics,
        calls: callSummaries,
        trends
      }
    } catch (error) {
      console.error('Error generating salesperson report:', error)
      throw error
    }
  }

  /**
   * Generate team report
   */
  async generateTeamReport(filters: ReportFilters): Promise<TeamReport> {
    try {
      // Get all salespeople
      let usersQuery = supabase
        .from('auth.users')
        .select('id, email, raw_user_meta_data')

      if (filters.salespersonIds && filters.salespersonIds.length > 0) {
        usersQuery = usersQuery.in('id', filters.salespersonIds)
      }

      const { data: users, error: usersError } = await usersQuery

      if (usersError) throw usersError

      // Generate individual reports
      const individualReports: SalespersonReport[] = []
      for (const user of users || []) {
        try {
          const report = await this.generateSalespersonReport(user.id, filters)
          individualReports.push(report)
        } catch (error) {
          console.error(`Error generating report for user ${user.id}:`, error)
        }
      }

      // Calculate team metrics
      const allCalls = individualReports.flatMap(r => r.calls)
      const teamMetrics = this.calculateMetrics(allCalls)

      // Create rankings
      const rankings = individualReports
        .map((report, index) => ({
          salesperson: report.salesperson.name,
          rank: index + 1,
          score: report.metrics.avgScore,
          improvement: report.trends.scoreImprovement
        }))
        .sort((a, b) => b.score - a.score)
        .map((item, index) => ({ ...item, rank: index + 1 }))

      // Generate insights
      const insights = this.generateTeamInsights(individualReports, teamMetrics)

      return {
        period: {
          from: filters.dateFrom || '',
          to: filters.dateTo || ''
        },
        teamMetrics,
        individualReports,
        rankings,
        insights
      }
    } catch (error) {
      console.error('Error generating team report:', error)
      throw error
    }
  }

  /**
   * Export report to specified format
   */
  async exportReport(
    report: SalespersonReport | TeamReport,
    options: ExportOptions
  ): Promise<Blob> {
    try {
      switch (options.format) {
        case 'pdf':
          return await this.exportToPDF(report, options)
        case 'excel':
          return await this.exportToExcel(report, options)
        case 'csv':
          return await this.exportToCSV(report, options)
        case 'json':
          return await this.exportToJSON(report, options)
        default:
          throw new Error(`Unsupported export format: ${options.format}`)
      }
    } catch (error) {
      console.error('Error exporting report:', error)
      throw error
    }
  }

  /**
   * Get available report templates
   */
  getReportTemplates(): Array<{
    id: string
    name: string
    description: string
    sections: string[]
  }> {
    return [
      {
        id: 'standard',
        name: 'Standard Report',
        description: 'Basic performance metrics and call summaries',
        sections: ['Overview', 'Performance Metrics', 'Call List', 'Recommendations']
      },
      {
        id: 'executive',
        name: 'Executive Summary',
        description: 'High-level overview for management',
        sections: ['Key Metrics', 'Trends', 'Top Performers', 'Action Items']
      },
      {
        id: 'detailed',
        name: 'Detailed Analysis',
        description: 'Comprehensive analysis with all available data',
        sections: ['Overview', 'Performance Metrics', 'Technique Analysis', 'Objection Handling', 'Call Transcripts', 'Recommendations', 'Trends']
      }
    ]
  }

  /**
   * Schedule recurring report
   */
  async scheduleReport(
    reportConfig: {
      type: 'salesperson' | 'team'
      filters: ReportFilters
      exportOptions: ExportOptions
      recipients: string[]
      frequency: 'daily' | 'weekly' | 'monthly'
      name: string
    }
  ): Promise<string> {
    try {
      const { data: userData } = await supabase.auth.getUser()
      if (!userData.user) throw new Error('User not authenticated')

      const { data, error } = await supabase
        .from('scheduled_reports')
        .insert({
          name: reportConfig.name,
          type: reportConfig.type,
          filters: reportConfig.filters,
          export_options: reportConfig.exportOptions,
          recipients: reportConfig.recipients,
          frequency: reportConfig.frequency,
          created_by: userData.user.id,
          is_active: true,
          next_run_at: this.calculateNextRun(reportConfig.frequency)
        })
        .select()
        .single()

      if (error) throw error

      return data.id
    } catch (error) {
      console.error('Error scheduling report:', error)
      throw error
    }
  }

  /**
   * Get scheduled reports for current user
   */
  async getScheduledReports(): Promise<Array<{
    id: string
    name: string
    type: string
    frequency: string
    next_run_at: string
    is_active: boolean
    created_at: string
  }>> {
    try {
      const { data: userData } = await supabase.auth.getUser()
      if (!userData.user) throw new Error('User not authenticated')

      const { data, error } = await supabase
        .from('scheduled_reports')
        .select('*')
        .eq('created_by', userData.user.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      return data || []
    } catch (error) {
      console.error('Error fetching scheduled reports:', error)
      throw error
    }
  }

  // Private helper methods

  private calculateMetrics(calls: CallSummary[]): PerformanceMetrics {
    const totalCalls = calls.length
    const completedCalls = calls.filter(c => c.status === 'completed')
    const callsWithScores = calls.filter(c => c.overall_score !== undefined)

    const avgScore = callsWithScores.length > 0
      ? callsWithScores.reduce((sum, c) => sum + (c.overall_score || 0), 0) / callsWithScores.length
      : 0

    const avgDuration = totalCalls > 0
      ? calls.reduce((sum, c) => sum + c.duration_seconds, 0) / totalCalls
      : 0

    const completionRate = totalCalls > 0 ? completedCalls.length / totalCalls : 0

    // Sentiment distribution
    const sentimentCounts = { positive: 0, neutral: 0, negative: 0 }
    calls.forEach(call => {
      if (call.customer_sentiment) {
        sentimentCounts[call.customer_sentiment as keyof typeof sentimentCounts]++
      }
    })

    const sentimentTotal = Object.values(sentimentCounts).reduce((sum, count) => sum + count, 0)
    const sentimentDistribution = {
      positive: sentimentTotal > 0 ? sentimentCounts.positive / sentimentTotal : 0,
      neutral: sentimentTotal > 0 ? sentimentCounts.neutral / sentimentTotal : 0,
      negative: sentimentTotal > 0 ? sentimentCounts.negative / sentimentTotal : 0
    }

    // Top techniques
    const techniqueMap = new Map<string, { count: number, totalEffectiveness: number }>()
    calls.forEach(call => {
      call.sales_techniques?.forEach(technique => {
        const current = techniqueMap.get(technique) || { count: 0, totalEffectiveness: 0 }
        techniqueMap.set(technique, {
          count: current.count + 1,
          totalEffectiveness: current.totalEffectiveness + (call.overall_score || 0)
        })
      })
    })

    const topTechniques = Array.from(techniqueMap.entries())
      .map(([technique, data]) => ({
        technique,
        count: data.count,
        avgEffectiveness: data.count > 0 ? data.totalEffectiveness / data.count : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    // Common objections
    const objectionMap = new Map<string, { count: number, resolved: number }>()
    calls.forEach(call => {
      call.objection_types?.forEach(objection => {
        const current = objectionMap.get(objection) || { count: 0, resolved: 0 }
        objectionMap.set(objection, {
          count: current.count + 1,
          resolved: current.resolved + (call.overall_score && call.overall_score >= 6 ? 1 : 0)
        })
      })
    })

    const commonObjections = Array.from(objectionMap.entries())
      .map(([type, data]) => ({
        type,
        count: data.count,
        resolutionRate: data.count > 0 ? data.resolved / data.count : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    return {
      totalCalls,
      avgScore,
      avgDuration,
      completionRate,
      sentimentDistribution,
      topTechniques,
      commonObjections
    }
  }

  private async calculateTrends(salespersonId: string, filters: ReportFilters) {
    // Calculate previous period for comparison
    const currentPeriodDays = filters.dateFrom && filters.dateTo
      ? Math.ceil((new Date(filters.dateTo).getTime() - new Date(filters.dateFrom).getTime()) / (1000 * 60 * 60 * 24))
      : 30

    const previousPeriodEnd = filters.dateFrom ? new Date(filters.dateFrom) : new Date()
    const previousPeriodStart = new Date(previousPeriodEnd.getTime() - (currentPeriodDays * 24 * 60 * 60 * 1000))

    try {
      const previousReport = await this.generateSalespersonReport(salespersonId, {
        ...filters,
        dateFrom: previousPeriodStart.toISOString(),
        dateTo: previousPeriodEnd.toISOString()
      })

      const currentReport = await this.generateSalespersonReport(salespersonId, filters)

      return {
        scoreImprovement: currentReport.metrics.avgScore - previousReport.metrics.avgScore,
        callVolumeChange: currentReport.metrics.totalCalls - previousReport.metrics.totalCalls,
        topImprovementAreas: ['Active Listening', 'Objection Handling', 'Closing Techniques'] // Simplified
      }
    } catch (error) {
      return {
        scoreImprovement: 0,
        callVolumeChange: 0,
        topImprovementAreas: []
      }
    }
  }

  private generateTeamInsights(reports: SalespersonReport[], teamMetrics: PerformanceMetrics): string[] {
    const insights: string[] = []

    // Top performer insight
    if (reports.length > 0) {
      const topPerformer = reports.reduce((best, current) =>
        current.metrics.avgScore > best.metrics.avgScore ? current : best
      )
      insights.push(`${topPerformer.salesperson.name} is the top performer with an average score of ${topPerformer.metrics.avgScore.toFixed(1)}`)
    }

    // Team average insight
    if (teamMetrics.avgScore > 7) {
      insights.push(`Team is performing well with an average score of ${teamMetrics.avgScore.toFixed(1)}`)
    } else if (teamMetrics.avgScore < 5) {
      insights.push(`Team performance needs improvement (average score: ${teamMetrics.avgScore.toFixed(1)})`)
    }

    // Most common technique
    if (teamMetrics.topTechniques.length > 0) {
      const topTechnique = teamMetrics.topTechniques[0]
      insights.push(`Most used technique: ${topTechnique.technique} (used in ${topTechnique.count} calls)`)
    }

    // Sentiment insight
    if (teamMetrics.sentimentDistribution.positive > 0.6) {
      insights.push(`Strong customer satisfaction with ${Math.round(teamMetrics.sentimentDistribution.positive * 100)}% positive sentiment`)
    }

    return insights
  }

  private async exportToPDF(report: any, options: ExportOptions): Promise<Blob> {
    // This would integrate with a PDF generation library like jsPDF or Puppeteer
    // For now, return a mock PDF blob
    const pdfContent = JSON.stringify(report, null, 2)
    return new Blob([pdfContent], { type: 'application/pdf' })
  }

  private async exportToExcel(report: any, options: ExportOptions): Promise<Blob> {
    // This would integrate with a library like SheetJS
    // For now, return a mock Excel blob
    const excelContent = JSON.stringify(report, null, 2)
    return new Blob([excelContent], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  }

  private async exportToCSV(report: any, options: ExportOptions): Promise<Blob> {
    let csvContent = ''

    if ('calls' in report) {
      // Individual report
      csvContent = 'Date,Duration,Score,Sentiment,Techniques,Objections\n'
      report.calls.forEach((call: CallSummary) => {
        csvContent += `${call.created_at},${call.duration_seconds},${call.overall_score || ''},${call.customer_sentiment || ''},"${call.sales_techniques?.join(';') || ''}","${call.objection_types?.join(';') || ''}"\n`
      })
    } else {
      // Team report
      csvContent = 'Salesperson,Total Calls,Avg Score,Avg Duration,Completion Rate\n'
      report.individualReports.forEach((individual: SalespersonReport) => {
        csvContent += `${individual.salesperson.name},${individual.metrics.totalCalls},${individual.metrics.avgScore.toFixed(2)},${individual.metrics.avgDuration.toFixed(0)},${(individual.metrics.completionRate * 100).toFixed(1)}%\n`
      })
    }

    return new Blob([csvContent], { type: 'text/csv' })
  }

  private async exportToJSON(report: any, options: ExportOptions): Promise<Blob> {
    const jsonContent = JSON.stringify(report, null, 2)
    return new Blob([jsonContent], { type: 'application/json' })
  }

  private calculateNextRun(frequency: string): string {
    const now = new Date()
    switch (frequency) {
      case 'daily':
        return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()
      case 'weekly':
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
      case 'monthly':
        const nextMonth = new Date(now)
        nextMonth.setMonth(nextMonth.getMonth() + 1)
        return nextMonth.toISOString()
      default:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()
    }
  }
}

export const reportsService = new ReportsService()
export default reportsService