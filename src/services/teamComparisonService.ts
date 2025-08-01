import { supabase } from '@/lib/supabase'

export interface SalespersonMetrics {
  id: string
  name: string
  email: string
  avatar_url?: string
  metrics: {
    totalCalls: number
    averageScore: number
    averageDuration: number
    completionRate: number
    improvementRate: number
    successRate: number
    topTechniques: { technique: string; usage: number; effectiveness: number }[]
    commonObjections: { objection: string; count: number; resolutionRate: number }[]
    sentimentDistribution: { positive: number; neutral: number; negative: number }
    weeklyTrends: { week: string; avgScore: number; callCount: number }[]
    monthlyTrends: { month: string; avgScore: number; callCount: number }[]
  }
  ranking: {
    overall: number
    byScore: number
    byCallVolume: number
    byImprovement: number
  }
  lastCallDate: string
  joinDate: string
}

export interface TeamComparisonFilters {
  dateFrom: string
  dateTo: string
  teamIds?: string[]
  salespersonIds?: string[]
  minCalls?: number
  includeInactive?: boolean
}

export interface TeamMetrics {
  totalSalespeople: number
  totalCalls: number
  averageScore: number
  averageDuration: number
  completionRate: number
  topPerformers: SalespersonMetrics[]
  improvementLeaders: SalespersonMetrics[]
  teamTrends: {
    date: string
    avgScore: number
    totalCalls: number
    activeMembers: number
  }[]
  techniqueComparison: {
    technique: string
    usage: { salesperson: string; count: number; effectiveness: number }[]
    averageEffectiveness: number
  }[]
  performanceDistribution: {
    range: string
    count: number
    percentage: number
  }[]
}

class TeamComparisonService {
  /**
   * Get team comparison data with filters
   */
  async getTeamComparison(filters: TeamComparisonFilters): Promise<{
    salespeople: SalespersonMetrics[]
    teamMetrics: TeamMetrics
  }> {
    try {
      // Get salespeople data
      const salespeople = await this.getSalespeopleMetrics(filters)
      
      // Calculate team metrics
      const teamMetrics = await this.calculateTeamMetrics(salespeople, filters)
      
      return {
        salespeople,
        teamMetrics
      }
    } catch (error) {
      console.error('Error getting team comparison:', error)
      throw error
    }
  }

  /**
   * Get individual salesperson metrics
   */
  private async getSalespeopleMetrics(filters: TeamComparisonFilters): Promise<SalespersonMetrics[]> {
    try {
      // Build query for salespeople with their calls
      let query = supabase
        .from('sales_calls')
        .select(`
          sales_person_id,
          created_at,
          duration_seconds,
          status,
          call_analyses!left(
            overall_score,
            sales_techniques,
            objection_handling,
            customer_sentiment
          ),
          profiles!inner(
            id,
            full_name,
            email,
            avatar_url,
            created_at
          )
        `)
        .gte('created_at', filters.dateFrom)
        .lte('created_at', filters.dateTo)

      // Apply filters
      if (filters.salespersonIds && filters.salespersonIds.length > 0) {
        query = query.in('sales_person_id', filters.salespersonIds)
      }

      const { data: callsData, error } = await query

      if (error) {
        throw error
      }

      // Group calls by salesperson
      const salespeopleMap = new Map<string, any>()
      
      callsData?.forEach(call => {
        const salespersonId = call.sales_person_id
        if (!salespeopleMap.has(salespersonId)) {
          salespeopleMap.set(salespersonId, {
            profile: call.profiles,
            calls: []
          })
        }
        salespeopleMap.get(salespersonId).calls.push(call)
      })

      // Calculate metrics for each salesperson
      const salespeople: SalespersonMetrics[] = []
      
      for (const [salespersonId, data] of salespeopleMap.entries()) {
        const { profile, calls } = data
        
        // Filter out calls without minimum call count if specified
        if (filters.minCalls && calls.length < filters.minCalls) {
          continue
        }

        const metrics = await this.calculateSalespersonMetrics(calls)
        
        salespeople.push({
          id: salespersonId,
          name: profile.full_name || 'Unknown',
          email: profile.email,
          avatar_url: profile.avatar_url,
          metrics,
          ranking: { overall: 0, byScore: 0, byCallVolume: 0, byImprovement: 0 }, // Will be calculated later
          lastCallDate: calls.length > 0 ? calls[calls.length - 1].created_at : '',
          joinDate: profile.created_at
        })
      }

      // Calculate rankings
      this.calculateRankings(salespeople)

      return salespeople
    } catch (error) {
      console.error('Error getting salespeople metrics:', error)
      throw error
    }
  }

  /**
   * Calculate metrics for a single salesperson
   */
  private async calculateSalespersonMetrics(calls: any[]): Promise<SalespersonMetrics['metrics']> {
    const validCalls = calls.filter(call => call.call_analyses && call.call_analyses.length > 0)
    const completedCalls = calls.filter(call => call.status === 'completed')
    
    // Basic metrics
    const totalCalls = calls.length
    const averageScore = validCalls.length > 0 
      ? validCalls.reduce((sum, call) => sum + (call.call_analyses[0]?.overall_score || 0), 0) / validCalls.length
      : 0
    const averageDuration = calls.length > 0
      ? calls.reduce((sum, call) => sum + (call.duration_seconds || 0), 0) / calls.length
      : 0
    const completionRate = calls.length > 0 ? completedCalls.length / calls.length : 0

    // Calculate improvement rate (comparing first half vs second half)
    const improvementRate = this.calculateImprovementRate(validCalls)
    
    // Success rate (calls with score >= 7)
    const successRate = validCalls.length > 0
      ? validCalls.filter(call => (call.call_analyses[0]?.overall_score || 0) >= 7).length / validCalls.length
      : 0

    // Top techniques
    const topTechniques = this.calculateTopTechniques(validCalls)
    
    // Common objections
    const commonObjections = this.calculateCommonObjections(validCalls)
    
    // Sentiment distribution
    const sentimentDistribution = this.calculateSentimentDistribution(validCalls)
    
    // Trends
    const weeklyTrends = this.calculateWeeklyTrends(validCalls)
    const monthlyTrends = this.calculateMonthlyTrends(validCalls)

    return {
      totalCalls,
      averageScore,
      averageDuration,
      completionRate,
      improvementRate,
      successRate,
      topTechniques,
      commonObjections,
      sentimentDistribution,
      weeklyTrends,
      monthlyTrends
    }
  }

  /**
   * Calculate improvement rate by comparing performance over time
   */
  private calculateImprovementRate(calls: any[]): number {
    if (calls.length < 4) return 0 // Need at least 4 calls for meaningful comparison
    
    const sortedCalls = calls.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    const midPoint = Math.floor(sortedCalls.length / 2)
    
    const firstHalf = sortedCalls.slice(0, midPoint)
    const secondHalf = sortedCalls.slice(midPoint)
    
    const firstAvg = firstHalf.reduce((sum, call) => sum + (call.call_analyses[0]?.overall_score || 0), 0) / firstHalf.length
    const secondAvg = secondHalf.reduce((sum, call) => sum + (call.call_analyses[0]?.overall_score || 0), 0) / secondHalf.length
    
    return firstAvg > 0 ? (secondAvg - firstAvg) / firstAvg : 0
  }

  /**
   * Calculate top techniques used by salesperson
   */
  private calculateTopTechniques(calls: any[]): { technique: string; usage: number; effectiveness: number }[] {
    const techniqueMap = new Map<string, { count: number; totalEffectiveness: number }>()
    
    calls.forEach(call => {
      const techniques = call.call_analyses[0]?.sales_techniques || []
      techniques.forEach((tech: any) => {
        const existing = techniqueMap.get(tech.technique) || { count: 0, totalEffectiveness: 0 }
        techniqueMap.set(tech.technique, {
          count: existing.count + 1,
          totalEffectiveness: existing.totalEffectiveness + (tech.effectiveness_score || 0)
        })
      })
    })
    
    return Array.from(techniqueMap.entries())
      .map(([technique, data]) => ({
        technique,
        usage: data.count,
        effectiveness: data.count > 0 ? data.totalEffectiveness / data.count : 0
      }))
      .sort((a, b) => b.usage - a.usage)
      .slice(0, 5)
  }

  /**
   * Calculate common objections and resolution rates
   */
  private calculateCommonObjections(calls: any[]): { objection: string; count: number; resolutionRate: number }[] {
    const objectionMap = new Map<string, { count: number; resolved: number }>()
    
    calls.forEach(call => {
      const objections = call.call_analyses[0]?.objection_handling || []
      objections.forEach((obj: any) => {
        const existing = objectionMap.get(obj.objection_type) || { count: 0, resolved: 0 }
        objectionMap.set(obj.objection_type, {
          count: existing.count + 1,
          resolved: existing.resolved + (obj.resolution_status === 'resolved' ? 1 : 0)
        })
      })
    })
    
    return Array.from(objectionMap.entries())
      .map(([objection, data]) => ({
        objection,
        count: data.count,
        resolutionRate: data.count > 0 ? data.resolved / data.count : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
  }

  /**
   * Calculate sentiment distribution
   */
  private calculateSentimentDistribution(calls: any[]): { positive: number; neutral: number; negative: number } {
    const distribution = { positive: 0, neutral: 0, negative: 0 }
    
    calls.forEach(call => {
      const sentiment = call.call_analyses[0]?.customer_sentiment?.overall_sentiment
      if (sentiment === 'positive') distribution.positive++
      else if (sentiment === 'negative') distribution.negative++
      else distribution.neutral++
    })
    
    const total = calls.length
    return {
      positive: total > 0 ? distribution.positive / total : 0,
      neutral: total > 0 ? distribution.neutral / total : 0,
      negative: total > 0 ? distribution.negative / total : 0
    }
  }

  /**
   * Calculate weekly performance trends
   */
  private calculateWeeklyTrends(calls: any[]): { week: string; avgScore: number; callCount: number }[] {
    const weekMap = new Map<string, { totalScore: number; count: number }>()
    
    calls.forEach(call => {
      const date = new Date(call.created_at)
      const weekStart = new Date(date.setDate(date.getDate() - date.getDay()))
      const weekKey = weekStart.toISOString().split('T')[0]
      
      const existing = weekMap.get(weekKey) || { totalScore: 0, count: 0 }
      const score = call.call_analyses[0]?.overall_score || 0
      
      weekMap.set(weekKey, {
        totalScore: existing.totalScore + score,
        count: existing.count + 1
      })
    })
    
    return Array.from(weekMap.entries())
      .map(([week, data]) => ({
        week,
        avgScore: data.count > 0 ? data.totalScore / data.count : 0,
        callCount: data.count
      }))
      .sort((a, b) => a.week.localeCompare(b.week))
  }

  /**
   * Calculate monthly performance trends
   */
  private calculateMonthlyTrends(calls: any[]): { month: string; avgScore: number; callCount: number }[] {
    const monthMap = new Map<string, { totalScore: number; count: number }>()
    
    calls.forEach(call => {
      const date = new Date(call.created_at)
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      
      const existing = monthMap.get(monthKey) || { totalScore: 0, count: 0 }
      const score = call.call_analyses[0]?.overall_score || 0
      
      monthMap.set(monthKey, {
        totalScore: existing.totalScore + score,
        count: existing.count + 1
      })
    })
    
    return Array.from(monthMap.entries())
      .map(([month, data]) => ({
        month,
        avgScore: data.count > 0 ? data.totalScore / data.count : 0,
        callCount: data.count
      }))
      .sort((a, b) => a.month.localeCompare(b.month))
  }

  /**
   * Calculate rankings for all salespeople
   */
  private calculateRankings(salespeople: SalespersonMetrics[]): void {
    // Sort by different criteria and assign rankings
    const byScore = [...salespeople].sort((a, b) => b.metrics.averageScore - a.metrics.averageScore)
    const byCallVolume = [...salespeople].sort((a, b) => b.metrics.totalCalls - a.metrics.totalCalls)
    const byImprovement = [...salespeople].sort((a, b) => b.metrics.improvementRate - a.metrics.improvementRate)
    
    // Calculate overall ranking (weighted average)
    const byOverall = [...salespeople].sort((a, b) => {
      const scoreA = (a.metrics.averageScore * 0.4) + (a.metrics.successRate * 0.3) + (a.metrics.improvementRate * 0.3)
      const scoreB = (b.metrics.averageScore * 0.4) + (b.metrics.successRate * 0.3) + (b.metrics.improvementRate * 0.3)
      return scoreB - scoreA
    })
    
    // Assign rankings
    salespeople.forEach(person => {
      person.ranking.overall = byOverall.findIndex(p => p.id === person.id) + 1
      person.ranking.byScore = byScore.findIndex(p => p.id === person.id) + 1
      person.ranking.byCallVolume = byCallVolume.findIndex(p => p.id === person.id) + 1
      person.ranking.byImprovement = byImprovement.findIndex(p => p.id === person.id) + 1
    })
  }

  /**
   * Calculate team-wide metrics
   */
  private async calculateTeamMetrics(salespeople: SalespersonMetrics[], filters: TeamComparisonFilters): Promise<TeamMetrics> {
    const totalSalespeople = salespeople.length
    const totalCalls = salespeople.reduce((sum, person) => sum + person.metrics.totalCalls, 0)
    const averageScore = salespeople.length > 0
      ? salespeople.reduce((sum, person) => sum + person.metrics.averageScore, 0) / salespeople.length
      : 0
    const averageDuration = salespeople.length > 0
      ? salespeople.reduce((sum, person) => sum + person.metrics.averageDuration, 0) / salespeople.length
      : 0
    const completionRate = salespeople.length > 0
      ? salespeople.reduce((sum, person) => sum + person.metrics.completionRate, 0) / salespeople.length
      : 0

    // Top performers (top 20% or minimum 3)
    const topPerformersCount = Math.max(3, Math.ceil(salespeople.length * 0.2))
    const topPerformers = salespeople
      .sort((a, b) => a.ranking.overall - b.ranking.overall)
      .slice(0, topPerformersCount)

    // Improvement leaders (top 20% by improvement rate)
    const improvementLeaders = salespeople
      .sort((a, b) => b.metrics.improvementRate - a.metrics.improvementRate)
      .slice(0, topPerformersCount)

    // Team trends (aggregate weekly data)
    const teamTrends = this.calculateTeamTrends(salespeople)
    
    // Technique comparison
    const techniqueComparison = this.calculateTechniqueComparison(salespeople)
    
    // Performance distribution
    const performanceDistribution = this.calculatePerformanceDistribution(salespeople)

    return {
      totalSalespeople,
      totalCalls,
      averageScore,
      averageDuration,
      completionRate,
      topPerformers,
      improvementLeaders,
      teamTrends,
      techniqueComparison,
      performanceDistribution
    }
  }

  /**
   * Calculate team performance trends over time
   */
  private calculateTeamTrends(salespeople: SalespersonMetrics[]): TeamMetrics['teamTrends'] {
    const dateMap = new Map<string, { totalScore: number; totalCalls: number; activeMembers: Set<string> }>()
    
    salespeople.forEach(person => {
      person.metrics.weeklyTrends.forEach(trend => {
        const existing = dateMap.get(trend.week) || { 
          totalScore: 0, 
          totalCalls: 0, 
          activeMembers: new Set() 
        }
        
        existing.totalScore += trend.avgScore * trend.callCount
        existing.totalCalls += trend.callCount
        existing.activeMembers.add(person.id)
        
        dateMap.set(trend.week, existing)
      })
    })
    
    return Array.from(dateMap.entries())
      .map(([date, data]) => ({
        date,
        avgScore: data.totalCalls > 0 ? data.totalScore / data.totalCalls : 0,
        totalCalls: data.totalCalls,
        activeMembers: data.activeMembers.size
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
  }

  /**
   * Calculate technique usage comparison across team
   */
  private calculateTechniqueComparison(salespeople: SalespersonMetrics[]): TeamMetrics['techniqueComparison'] {
    const techniqueMap = new Map<string, { usage: { salesperson: string; count: number; effectiveness: number }[]; totalEffectiveness: number; totalUsage: number }>()
    
    salespeople.forEach(person => {
      person.metrics.topTechniques.forEach(technique => {
        const existing = techniqueMap.get(technique.technique) || { 
          usage: [], 
          totalEffectiveness: 0, 
          totalUsage: 0 
        }
        
        existing.usage.push({
          salesperson: person.name,
          count: technique.usage,
          effectiveness: technique.effectiveness
        })
        existing.totalEffectiveness += technique.effectiveness
        existing.totalUsage += technique.usage
        
        techniqueMap.set(technique.technique, existing)
      })
    })
    
    return Array.from(techniqueMap.entries())
      .map(([technique, data]) => ({
        technique,
        usage: data.usage.sort((a, b) => b.count - a.count),
        averageEffectiveness: data.usage.length > 0 ? data.totalEffectiveness / data.usage.length : 0
      }))
      .sort((a, b) => b.averageEffectiveness - a.averageEffectiveness)
      .slice(0, 10)
  }

  /**
   * Calculate performance distribution across team
   */
  private calculatePerformanceDistribution(salespeople: SalespersonMetrics[]): TeamMetrics['performanceDistribution'] {
    const ranges = [
      { range: '9-10 (Excellent)', min: 9, max: 10 },
      { range: '7-8 (Good)', min: 7, max: 8.99 },
      { range: '5-6 (Average)', min: 5, max: 6.99 },
      { range: '3-4 (Below Average)', min: 3, max: 4.99 },
      { range: '0-2 (Poor)', min: 0, max: 2.99 }
    ]
    
    const total = salespeople.length
    
    return ranges.map(range => {
      const count = salespeople.filter(person => 
        person.metrics.averageScore >= range.min && person.metrics.averageScore <= range.max
      ).length
      
      return {
        range: range.range,
        count,
        percentage: total > 0 ? count / total : 0
      }
    })
  }

  /**
   * Get detailed comparison between specific salespeople
   */
  async getDetailedComparison(salespersonIds: string[], filters: TeamComparisonFilters): Promise<{
    salespeople: SalespersonMetrics[]
    comparison: {
      metric: string
      values: { salesperson: string; value: number; rank: number }[]
    }[]
  }> {
    try {
      const comparisonFilters = {
        ...filters,
        salespersonIds
      }
      
      const { salespeople } = await this.getTeamComparison(comparisonFilters)
      
      // Create detailed comparison metrics
      const metrics = [
        'averageScore',
        'totalCalls',
        'successRate',
        'improvementRate',
        'completionRate',
        'averageDuration'
      ]
      
      const comparison = metrics.map(metric => {
        const values = salespeople.map(person => ({
          salesperson: person.name,
          value: (person.metrics as any)[metric],
          rank: 0
        }))
        
        // Sort and assign ranks
        values.sort((a, b) => b.value - a.value)
        values.forEach((item, index) => {
          item.rank = index + 1
        })
        
        return {
          metric,
          values
        }
      })
      
      return {
        salespeople,
        comparison
      }
    } catch (error) {
      console.error('Error getting detailed comparison:', error)
      throw error
    }
  }
}

export const teamComparisonService = new TeamComparisonService()
export default teamComparisonService