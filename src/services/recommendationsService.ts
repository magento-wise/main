import { supabase } from '@/lib/supabase'

export interface Recommendation {
  id: string
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  category: 'technique' | 'objection_handling' | 'communication' | 'closing' | 'discovery'
  specific_example: string
  suggested_improvement: string
  impact_score: number
  actionable_steps: string[]
  related_timestamp?: number
}

export interface RecommendationRequest {
  callId: string
  analysisId?: string
  focusAreas?: string[]
}

export interface RecommendationResponse {
  success: boolean
  callId: string
  recommendations: Recommendation[]
  summary: {
    total_recommendations: number
    high_priority: number
    medium_priority: number
    low_priority: number
    categories: string[]
    avg_impact_score: number
  }
}

export interface CallRecommendations {
  id: string
  call_id: string
  analysis_id: string
  recommendations: Recommendation[]
  priority_order: number[]
  improvement_areas: string[]
  suggested_phrases: string[]
  created_at: string
}

class RecommendationsService {
  /**
   * Generate recommendations for a specific call
   */
  async generateRecommendations(request: RecommendationRequest): Promise<RecommendationResponse> {
    try {
      const { data, error } = await supabase.functions.invoke('generate-recommendations', {
        body: request
      })

      if (error) {
        throw new Error(`Failed to generate recommendations: ${error.message}`)
      }

      return data as RecommendationResponse
    } catch (error) {
      console.error('Error generating recommendations:', error)
      throw error
    }
  }

  /**
   * Get existing recommendations for a call
   */
  async getCallRecommendations(callId: string): Promise<CallRecommendations | null> {
    try {
      const { data, error } = await supabase
        .from('call_recommendations')
        .select('*')
        .eq('call_id', callId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // No recommendations found
          return null
        }
        throw error
      }

      return data as CallRecommendations
    } catch (error) {
      console.error('Error fetching call recommendations:', error)
      throw error
    }
  }

  /**
   * Get recommendations for multiple calls (for dashboard)
   */
  async getRecentRecommendations(limit: number = 10): Promise<CallRecommendations[]> {
    try {
      const { data, error } = await supabase
        .from('call_recommendations')
        .select(`
          *,
          sales_calls!inner(
            id,
            created_at,
            sales_person_id,
            customer_info
          )
        `)
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) {
        throw error
      }

      return data as CallRecommendations[]
    } catch (error) {
      console.error('Error fetching recent recommendations:', error)
      throw error
    }
  }

  /**
   * Mark a recommendation as completed/acted upon
   */
  async markRecommendationCompleted(callId: string, recommendationId: string): Promise<void> {
    try {
      // Get current recommendations
      const callRecommendations = await this.getCallRecommendations(callId)
      if (!callRecommendations) {
        throw new Error('Recommendations not found')
      }

      // Update the specific recommendation
      const updatedRecommendations = callRecommendations.recommendations.map(rec => 
        rec.id === recommendationId 
          ? { ...rec, completed: true, completed_at: new Date().toISOString() }
          : rec
      )

      // Save back to database
      const { error } = await supabase
        .from('call_recommendations')
        .update({ recommendations: updatedRecommendations })
        .eq('call_id', callId)

      if (error) {
        throw error
      }
    } catch (error) {
      console.error('Error marking recommendation as completed:', error)
      throw error
    }
  }

  /**
   * Get improvement areas summary for a salesperson
   */
  async getImprovementAreasSummary(salespersonId: string, days: number = 30): Promise<{
    areas: { [key: string]: number }
    trends: { [key: string]: 'improving' | 'stable' | 'declining' }
    totalRecommendations: number
  }> {
    try {
      const { data, error } = await supabase
        .from('call_recommendations')
        .select(`
          improvement_areas,
          created_at,
          sales_calls!inner(
            sales_person_id
          )
        `)
        .eq('sales_calls.sales_person_id', salespersonId)
        .gte('created_at', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())

      if (error) {
        throw error
      }

      // Aggregate improvement areas
      const areas: { [key: string]: number } = {}
      let totalRecommendations = 0

      data.forEach(rec => {
        totalRecommendations += rec.improvement_areas?.length || 0
        rec.improvement_areas?.forEach((area: string) => {
          areas[area] = (areas[area] || 0) + 1
        })
      })

      // Calculate trends (simplified - would need more historical data for real trends)
      const trends: { [key: string]: 'improving' | 'stable' | 'declining' } = {}
      Object.keys(areas).forEach(area => {
        trends[area] = 'stable' // Placeholder - would calculate based on historical data
      })

      return {
        areas,
        trends,
        totalRecommendations
      }
    } catch (error) {
      console.error('Error fetching improvement areas summary:', error)
      throw error
    }
  }

  /**
   * Get top recommended phrases/techniques
   */
  async getTopSuggestedPhrases(salespersonId?: string, limit: number = 20): Promise<{
    phrase: string
    frequency: number
    category: string
  }[]> {
    try {
      let query = supabase
        .from('call_recommendations')
        .select(`
          suggested_phrases,
          recommendations,
          sales_calls!inner(
            sales_person_id
          )
        `)

      if (salespersonId) {
        query = query.eq('sales_calls.sales_person_id', salespersonId)
      }

      const { data, error } = await query

      if (error) {
        throw error
      }

      // Aggregate phrases
      const phraseMap: { [key: string]: { frequency: number, categories: Set<string> } } = {}

      data.forEach(rec => {
        rec.suggested_phrases?.forEach((phrase: string) => {
          if (!phraseMap[phrase]) {
            phraseMap[phrase] = { frequency: 0, categories: new Set() }
          }
          phraseMap[phrase].frequency += 1

          // Add categories from recommendations
          rec.recommendations?.forEach((recommendation: Recommendation) => {
            if (recommendation.suggested_improvement.includes(phrase)) {
              phraseMap[phrase].categories.add(recommendation.category)
            }
          })
        })
      })

      // Convert to array and sort by frequency
      const phrases = Object.entries(phraseMap)
        .map(([phrase, data]) => ({
          phrase,
          frequency: data.frequency,
          category: Array.from(data.categories)[0] || 'general'
        }))
        .sort((a, b) => b.frequency - a.frequency)
        .slice(0, limit)

      return phrases
    } catch (error) {
      console.error('Error fetching top suggested phrases:', error)
      throw error
    }
  }

  /**
   * Check if recommendations exist for a call
   */
  async hasRecommendations(callId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('call_recommendations')
        .select('id')
        .eq('call_id', callId)
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      return !!data
    } catch (error) {
      console.error('Error checking recommendations existence:', error)
      return false
    }
  }

  /**
   * Get recommendation statistics for analytics
   */
  async getRecommendationStats(salespersonId?: string, days: number = 30): Promise<{
    totalRecommendations: number
    averageImpactScore: number
    priorityDistribution: { high: number, medium: number, low: number }
    categoryDistribution: { [key: string]: number }
    completionRate: number
  }> {
    try {
      let query = supabase
        .from('call_recommendations')
        .select(`
          recommendations,
          sales_calls!inner(
            sales_person_id
          )
        `)
        .gte('created_at', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())

      if (salespersonId) {
        query = query.eq('sales_calls.sales_person_id', salespersonId)
      }

      const { data, error } = await query

      if (error) {
        throw error
      }

      let totalRecommendations = 0
      let totalImpactScore = 0
      let completedRecommendations = 0
      const priorityDistribution = { high: 0, medium: 0, low: 0 }
      const categoryDistribution: { [key: string]: number } = {}

      data.forEach(rec => {
        rec.recommendations?.forEach((recommendation: Recommendation & { completed?: boolean }) => {
          totalRecommendations++
          totalImpactScore += recommendation.impact_score
          
          if (recommendation.completed) {
            completedRecommendations++
          }

          priorityDistribution[recommendation.priority]++
          categoryDistribution[recommendation.category] = (categoryDistribution[recommendation.category] || 0) + 1
        })
      })

      return {
        totalRecommendations,
        averageImpactScore: totalRecommendations > 0 ? totalImpactScore / totalRecommendations : 0,
        priorityDistribution,
        categoryDistribution,
        completionRate: totalRecommendations > 0 ? completedRecommendations / totalRecommendations : 0
      }
    } catch (error) {
      console.error('Error fetching recommendation stats:', error)
      throw error
    }
  }
}

export const recommendationsService = new RecommendationsService()
export default recommendationsService