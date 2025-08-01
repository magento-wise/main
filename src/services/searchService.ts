import { supabase } from '@/lib/supabase'

export interface SearchFilters {
  // Text search
  query?: string
  searchIn?: ('transcription' | 'customer_info' | 'recommendations')[]
  
  // Date filters
  dateFrom?: string
  dateTo?: string
  dateRange?: 'today' | 'yesterday' | 'last_7_days' | 'last_30_days' | 'last_90_days' | 'custom'
  
  // User filters
  salespersonId?: string
  salespersonIds?: string[]
  
  // Score filters
  minScore?: number
  maxScore?: number
  scoreRange?: 'excellent' | 'good' | 'average' | 'needs_improvement'
  
  // Status filters
  status?: ('uploaded' | 'processing' | 'transcribed' | 'audio_analyzed' | 'analyzed' | 'completed' | 'failed')[]
  
  // Technique filters
  salesTechniques?: string[]
  objectionTypes?: string[]
  
  // Sentiment filters
  customerSentiment?: ('positive' | 'neutral' | 'negative')[]
  
  // Duration filters
  minDuration?: number // in seconds
  maxDuration?: number // in seconds
  
  // Call direction
  callDirection?: ('inbound' | 'outbound')[]
  
  // Sorting
  sortBy?: 'created_at' | 'duration_seconds' | 'overall_score' | 'customer_sentiment'
  sortOrder?: 'asc' | 'desc'
  
  // Pagination
  page?: number
  limit?: number
}

export interface SearchResult {
  id: string
  sales_person_id: string
  customer_info: any
  audio_url: string
  duration_seconds: number
  created_at: string
  status: string
  analysis?: {
    overall_score: number
    customer_sentiment: {
      overall_sentiment: 'positive' | 'neutral' | 'negative'
    }
    sales_techniques: any[]
    objection_handling: any[]
  }
  transcription?: {
    transcription_text: string
    speakers: any[]
  }
  recommendations?: {
    recommendations: any[]
  }
  // Search highlighting
  highlights?: {
    field: string
    matches: string[]
  }[]
}

export interface SearchResponse {
  results: SearchResult[]
  total: number
  page: number
  limit: number
  totalPages: number
  filters: SearchFilters
  searchTime: number
  suggestions?: string[]
}

export interface SavedSearch {
  id: string
  name: string
  description?: string
  filters: SearchFilters
  user_id: string
  is_favorite: boolean
  created_at: string
  updated_at: string
  usage_count: number
  last_used_at?: string
}

class SearchService {
  /**
   * Perform advanced search with filters
   */
  async search(filters: SearchFilters): Promise<SearchResponse> {
    const startTime = Date.now()
    
    try {
      // Build the query
      let query = supabase
        .from('sales_calls')
        .select(`
          *,
          call_analyses!left(
            overall_score,
            customer_sentiment,
            sales_techniques,
            objection_handling
          ),
          call_transcriptions!left(
            transcription_text,
            speakers
          ),
          call_recommendations!left(
            recommendations
          )
        `)

      // Apply filters
      query = this.applyFilters(query, filters)

      // Apply sorting
      const sortBy = filters.sortBy || 'created_at'
      const sortOrder = filters.sortOrder || 'desc'
      query = query.order(sortBy, { ascending: sortOrder === 'asc' })

      // Apply pagination
      const page = filters.page || 1
      const limit = filters.limit || 20
      const offset = (page - 1) * limit
      query = query.range(offset, offset + limit - 1)

      const { data, error, count } = await query

      if (error) {
        throw error
      }

      // Process results for highlighting
      const results = await this.processSearchResults(data || [], filters)

      // Get total count for pagination
      const totalCount = count || 0
      const totalPages = Math.ceil(totalCount / limit)

      const searchTime = Date.now() - startTime

      return {
        results,
        total: totalCount,
        page,
        limit,
        totalPages,
        filters,
        searchTime,
        suggestions: await this.generateSearchSuggestions(filters)
      }
    } catch (error) {
      console.error('Search error:', error)
      throw error
    }
  }

  /**
   * Apply filters to the query
   */
  private applyFilters(query: any, filters: SearchFilters) {
    // Date filters
    if (filters.dateFrom) {
      query = query.gte('created_at', filters.dateFrom)
    }
    if (filters.dateTo) {
      query = query.lte('created_at', filters.dateTo)
    }
    if (filters.dateRange && filters.dateRange !== 'custom') {
      const dateRange = this.getDateRange(filters.dateRange)
      query = query.gte('created_at', dateRange.from)
      if (dateRange.to) {
        query = query.lte('created_at', dateRange.to)
      }
    }

    // Salesperson filters
    if (filters.salespersonId) {
      query = query.eq('sales_person_id', filters.salespersonId)
    }
    if (filters.salespersonIds && filters.salespersonIds.length > 0) {
      query = query.in('sales_person_id', filters.salespersonIds)
    }

    // Status filters
    if (filters.status && filters.status.length > 0) {
      query = query.in('status', filters.status)
    }

    // Duration filters
    if (filters.minDuration) {
      query = query.gte('duration_seconds', filters.minDuration)
    }
    if (filters.maxDuration) {
      query = query.lte('duration_seconds', filters.maxDuration)
    }

    // Call direction filters
    if (filters.callDirection && filters.callDirection.length > 0) {
      query = query.in('customer_info->call_direction', filters.callDirection)
    }

    return query
  }

  /**
   * Process search results for highlighting and additional filtering
   */
  private async processSearchResults(data: any[], filters: SearchFilters): Promise<SearchResult[]> {
    const results: SearchResult[] = []

    for (const item of data) {
      const result: SearchResult = {
        id: item.id,
        sales_person_id: item.sales_person_id,
        customer_info: item.customer_info,
        audio_url: item.audio_url,
        duration_seconds: item.duration_seconds,
        created_at: item.created_at,
        status: item.status,
        analysis: item.call_analyses?.[0],
        transcription: item.call_transcriptions?.[0],
        recommendations: item.call_recommendations?.[0]
      }

      // Apply score filters (post-query filtering since it's in related table)
      if (filters.minScore && result.analysis?.overall_score && result.analysis.overall_score < filters.minScore) {
        continue
      }
      if (filters.maxScore && result.analysis?.overall_score && result.analysis.overall_score > filters.maxScore) {
        continue
      }
      if (filters.scoreRange) {
        const scoreInRange = this.isScoreInRange(result.analysis?.overall_score, filters.scoreRange)
        if (!scoreInRange) continue
      }

      // Apply sentiment filters
      if (filters.customerSentiment && filters.customerSentiment.length > 0) {
        const sentiment = result.analysis?.customer_sentiment?.overall_sentiment
        if (!sentiment || !filters.customerSentiment.includes(sentiment)) {
          continue
        }
      }

      // Apply text search and highlighting
      if (filters.query) {
        const highlights = this.findHighlights(result, filters.query, filters.searchIn)
        if (highlights.length === 0) {
          continue // No matches found
        }
        result.highlights = highlights
      }

      // Apply technique filters
      if (filters.salesTechniques && filters.salesTechniques.length > 0) {
        const techniques = result.analysis?.sales_techniques?.map((t: any) => t.technique) || []
        const hasMatchingTechnique = filters.salesTechniques.some(filter => 
          techniques.some((tech: string) => tech.toLowerCase().includes(filter.toLowerCase()))
        )
        if (!hasMatchingTechnique) continue
      }

      // Apply objection type filters
      if (filters.objectionTypes && filters.objectionTypes.length > 0) {
        const objectionTypes = result.analysis?.objection_handling?.map((o: any) => o.objection_type) || []
        const hasMatchingObjection = filters.objectionTypes.some(filter =>
          objectionTypes.some((type: string) => type.toLowerCase().includes(filter.toLowerCase()))
        )
        if (!hasMatchingObjection) continue
      }

      results.push(result)
    }

    return results
  }

  /**
   * Find text highlights in search results
   */
  private findHighlights(result: SearchResult, query: string, searchIn?: string[]): { field: string, matches: string[] }[] {
    const highlights: { field: string, matches: string[] }[] = []
    const searchTerms = query.toLowerCase().split(' ').filter(term => term.length > 2)
    
    const fieldsToSearch = searchIn || ['transcription', 'customer_info', 'recommendations']

    // Search in transcription
    if (fieldsToSearch.includes('transcription') && result.transcription?.transcription_text) {
      const matches = this.findMatches(result.transcription.transcription_text, searchTerms)
      if (matches.length > 0) {
        highlights.push({ field: 'transcription', matches })
      }
    }

    // Search in customer info
    if (fieldsToSearch.includes('customer_info') && result.customer_info) {
      const customerText = JSON.stringify(result.customer_info).toLowerCase()
      const matches = this.findMatches(customerText, searchTerms)
      if (matches.length > 0) {
        highlights.push({ field: 'customer_info', matches })
      }
    }

    // Search in recommendations
    if (fieldsToSearch.includes('recommendations') && result.recommendations?.recommendations) {
      const recommendationsText = result.recommendations.recommendations
        .map((r: any) => `${r.title} ${r.description} ${r.suggested_improvement}`)
        .join(' ')
      const matches = this.findMatches(recommendationsText, searchTerms)
      if (matches.length > 0) {
        highlights.push({ field: 'recommendations', matches })
      }
    }

    return highlights
  }

  /**
   * Find matching text snippets
   */
  private findMatches(text: string, searchTerms: string[]): string[] {
    const matches: string[] = []
    const lowerText = text.toLowerCase()

    for (const term of searchTerms) {
      const index = lowerText.indexOf(term)
      if (index !== -1) {
        // Extract context around the match
        const start = Math.max(0, index - 50)
        const end = Math.min(text.length, index + term.length + 50)
        const snippet = text.substring(start, end)
        matches.push(snippet)
      }
    }

    return matches
  }

  /**
   * Check if score is in specified range
   */
  private isScoreInRange(score: number | undefined, range: string): boolean {
    if (!score) return false

    switch (range) {
      case 'excellent': return score >= 8
      case 'good': return score >= 6 && score < 8
      case 'average': return score >= 4 && score < 6
      case 'needs_improvement': return score < 4
      default: return true
    }
  }

  /**
   * Get date range based on preset
   */
  private getDateRange(range: string): { from: string, to?: string } {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    switch (range) {
      case 'today':
        return { from: today.toISOString() }
      case 'yesterday':
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)
        return { 
          from: yesterday.toISOString(),
          to: today.toISOString()
        }
      case 'last_7_days':
        const week = new Date(today)
        week.setDate(week.getDate() - 7)
        return { from: week.toISOString() }
      case 'last_30_days':
        const month = new Date(today)
        month.setDate(month.getDate() - 30)
        return { from: month.toISOString() }
      case 'last_90_days':
        const quarter = new Date(today)
        quarter.setDate(quarter.getDate() - 90)
        return { from: quarter.toISOString() }
      default:
        return { from: new Date(0).toISOString() }
    }
  }

  /**
   * Generate search suggestions based on current filters
   */
  private async generateSearchSuggestions(filters: SearchFilters): Promise<string[]> {
    const suggestions: string[] = []

    // Add common search terms based on existing data
    if (!filters.query) {
      suggestions.push(
        'price objection',
        'closing techniques',
        'discovery questions',
        'follow up',
        'budget discussion'
      )
    }

    return suggestions
  }

  /**
   * Save a search for later use
   */
  async saveSearch(name: string, filters: SearchFilters, description?: string): Promise<SavedSearch> {
    try {
      const { data: userData } = await supabase.auth.getUser()
      if (!userData.user) {
        throw new Error('User not authenticated')
      }

      const searchData = {
        name,
        description,
        filters,
        user_id: userData.user.id,
        is_favorite: false,
        usage_count: 0
      }

      const { data, error } = await supabase
        .from('saved_searches')
        .insert(searchData)
        .select()
        .single()

      if (error) {
        throw error
      }

      return data as SavedSearch
    } catch (error) {
      console.error('Error saving search:', error)
      throw error
    }
  }

  /**
   * Get saved searches for current user
   */
  async getSavedSearches(): Promise<SavedSearch[]> {
    try {
      const { data: userData } = await supabase.auth.getUser()
      if (!userData.user) {
        throw new Error('User not authenticated')
      }

      const { data, error } = await supabase
        .from('saved_searches')
        .select('*')
        .eq('user_id', userData.user.id)
        .order('last_used_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })

      if (error) {
        throw error
      }

      return data as SavedSearch[]
    } catch (error) {
      console.error('Error fetching saved searches:', error)
      throw error
    }
  }

  /**
   * Update usage statistics for a saved search
   */
  async updateSearchUsage(searchId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('saved_searches')
        .update({
          usage_count: supabase.raw('usage_count + 1'),
          last_used_at: new Date().toISOString()
        })
        .eq('id', searchId)

      if (error) {
        throw error
      }
    } catch (error) {
      console.error('Error updating search usage:', error)
      throw error
    }
  }

  /**
   * Delete a saved search
   */
  async deleteSavedSearch(searchId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('saved_searches')
        .delete()
        .eq('id', searchId)

      if (error) {
        throw error
      }
    } catch (error) {
      console.error('Error deleting saved search:', error)
      throw error
    }
  }

  /**
   * Toggle favorite status of a saved search
   */
  async toggleSearchFavorite(searchId: string): Promise<void> {
    try {
      // First get current status
      const { data: currentSearch, error: fetchError } = await supabase
        .from('saved_searches')
        .select('is_favorite')
        .eq('id', searchId)
        .single()

      if (fetchError) {
        throw fetchError
      }

      // Toggle the favorite status
      const { error } = await supabase
        .from('saved_searches')
        .update({ is_favorite: !currentSearch.is_favorite })
        .eq('id', searchId)

      if (error) {
        throw error
      }
    } catch (error) {
      console.error('Error toggling search favorite:', error)
      throw error
    }
  }

  /**
   * Get search analytics
   */
  async getSearchAnalytics(days: number = 30): Promise<{
    totalSearches: number
    topSearchTerms: { term: string, count: number }[]
    topFilters: { filter: string, count: number }[]
    avgResultsPerSearch: number
  }> {
    try {
      // This would require a search_analytics table to track searches
      // For now, return mock data
      return {
        totalSearches: 0,
        topSearchTerms: [],
        topFilters: [],
        avgResultsPerSearch: 0
      }
    } catch (error) {
      console.error('Error fetching search analytics:', error)
      throw error
    }
  }
}

export const searchService = new SearchService()
export default searchService