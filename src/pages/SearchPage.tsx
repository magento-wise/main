import React, { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Search,
  Filter,
  BookOpen,
  TrendingUp,
  Clock,
  Users
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AdvancedSearch } from '@/components/search/AdvancedSearch'
import { SearchResults } from '@/components/search/SearchResults'
import { searchService, type SearchFilters, type SearchResponse } from '@/services/searchService'
import { toast } from '@/components/ui/use-toast'

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchResponse, setSearchResponse] = useState<SearchResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<SearchFilters>({})
  const [searchStats, setSearchStats] = useState({
    totalCalls: 0,
    avgScore: 0,
    topTechniques: [] as string[],
    recentSearches: [] as string[]
  })

  // Initialize filters from URL params
  useEffect(() => {
    const urlFilters: SearchFilters = {}
    
    // Parse URL parameters
    const query = searchParams.get('q')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')
    const salesperson = searchParams.get('salesperson')
    const minScore = searchParams.get('minScore')
    const maxScore = searchParams.get('maxScore')
    const status = searchParams.get('status')
    const sentiment = searchParams.get('sentiment')
    const page = searchParams.get('page')

    if (query) urlFilters.query = query
    if (dateFrom) urlFilters.dateFrom = dateFrom
    if (dateTo) urlFilters.dateTo = dateTo
    if (salesperson) urlFilters.salespersonId = salesperson
    if (minScore) urlFilters.minScore = Number(minScore)
    if (maxScore) urlFilters.maxScore = Number(maxScore)
    if (status) urlFilters.status = status.split(',') as any
    if (sentiment) urlFilters.customerSentiment = sentiment.split(',') as any
    if (page) urlFilters.page = Number(page)

    if (Object.keys(urlFilters).length > 0) {
      setFilters(urlFilters)
      performSearch(urlFilters)
    }
  }, [])

  // Load search statistics
  useEffect(() => {
    loadSearchStats()
  }, [])

  const loadSearchStats = async () => {
    try {
      // This would typically come from an analytics service
      // For now, we'll use mock data
      setSearchStats({
        totalCalls: 1247,
        avgScore: 7.2,
        topTechniques: ['SPIN Selling', 'Active Listening', 'Value Proposition'],
        recentSearches: ['price objection', 'closing techniques', 'discovery questions']
      })
    } catch (error) {
      console.error('Error loading search stats:', error)
    }
  }

  const performSearch = useCallback(async (searchFilters: SearchFilters) => {
    try {
      setLoading(true)
      const response = await searchService.search(searchFilters)
      setSearchResponse(response)
      
      // Update URL with search parameters
      updateUrlParams(searchFilters)
    } catch (error) {
      console.error('Search error:', error)
      toast({
        title: "Search Error",
        description: "Failed to perform search. Please try again.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }, [])

  const updateUrlParams = (searchFilters: SearchFilters) => {
    const params = new URLSearchParams()
    
    if (searchFilters.query) params.set('q', searchFilters.query)
    if (searchFilters.dateFrom) params.set('dateFrom', searchFilters.dateFrom)
    if (searchFilters.dateTo) params.set('dateTo', searchFilters.dateTo)
    if (searchFilters.salespersonId) params.set('salesperson', searchFilters.salespersonId)
    if (searchFilters.minScore) params.set('minScore', searchFilters.minScore.toString())
    if (searchFilters.maxScore) params.set('maxScore', searchFilters.maxScore.toString())
    if (searchFilters.status && searchFilters.status.length > 0) {
      params.set('status', searchFilters.status.join(','))
    }
    if (searchFilters.customerSentiment && searchFilters.customerSentiment.length > 0) {
      params.set('sentiment', searchFilters.customerSentiment.join(','))
    }
    if (searchFilters.page && searchFilters.page > 1) {
      params.set('page', searchFilters.page.toString())
    }

    setSearchParams(params)
  }

  const handleSearch = (searchFilters: SearchFilters) => {
    setFilters(searchFilters)
    performSearch(searchFilters)
  }

  const handleFiltersChange = (newFilters: SearchFilters) => {
    const updatedFilters = { ...filters, ...newFilters }
    setFilters(updatedFilters)
  }

  const handlePageChange = (page: number) => {
    const updatedFilters = { ...filters, page }
    handleSearch(updatedFilters)
  }

  const handleQuickSearch = (query: string) => {
    const quickFilters = { ...filters, query, page: 1 }
    handleSearch(quickFilters)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Search Calls</h1>
          <p className="text-gray-600 mt-1">
            Find and analyze your sales conversations with advanced search and filtering
          </p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Calls</p>
                <p className="text-2xl font-bold text-gray-900">
                  {searchStats.totalCalls.toLocaleString()}
                </p>
              </div>
              <BookOpen className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Average Score</p>
                <p className="text-2xl font-bold text-gray-900">
                  {searchStats.avgScore}/10
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Search Results</p>
                <p className="text-2xl font-bold text-gray-900">
                  {searchResponse?.total.toLocaleString() || '0'}
                </p>
              </div>
              <Search className="w-8 h-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Search Time</p>
                <p className="text-2xl font-bold text-gray-900">
                  {searchResponse?.searchTime || 0}ms
                </p>
              </div>
              <Clock className="w-8 h-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Search Suggestions */}
      {!searchResponse && searchStats.recentSearches.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick Search</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600 mb-2">Popular searches:</p>
                <div className="flex flex-wrap gap-2">
                  {searchStats.recentSearches.map((search, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleQuickSearch(search)}
                    >
                      <Search className="w-3 h-3 mr-1" />
                      {search}
                    </Badge>
                  ))}
                </div>
              </div>
              
              <div>
                <p className="text-sm text-gray-600 mb-2">Top techniques:</p>
                <div className="flex flex-wrap gap-2">
                  {searchStats.topTechniques.map((technique, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="cursor-pointer hover:bg-blue-50"
                      onClick={() => handleSearch({ 
                        ...filters, 
                        salesTechniques: [technique],
                        page: 1 
                      })}
                    >
                      <TrendingUp className="w-3 h-3 mr-1" />
                      {technique}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Search Filters */}
        <div className="lg:col-span-1">
          <AdvancedSearch
            onSearch={handleSearch}
            onFiltersChange={handleFiltersChange}
            initialFilters={filters}
            compact={false}
          />
        </div>

        {/* Search Results */}
        <div className="lg:col-span-3">
          <SearchResults
            searchResponse={searchResponse}
            loading={loading}
            onPageChange={handlePageChange}
            onFiltersChange={handleFiltersChange}
          />
        </div>
      </div>

      {/* Search Tips */}
      {!searchResponse && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <Filter className="w-5 h-5 mr-2" />
              Search Tips
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Text Search</h4>
                <ul className="space-y-1 text-gray-600">
                  <li>• Use quotes for exact phrases: "price objection"</li>
                  <li>• Search in transcriptions, customer info, or recommendations</li>
                  <li>• Results are highlighted for easy scanning</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Filters</h4>
                <ul className="space-y-1 text-gray-600">
                  <li>• Combine multiple filters for precise results</li>
                  <li>• Use score ranges to find top or struggling calls</li>
                  <li>• Filter by sales techniques and objection types</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Date Ranges</h4>
                <ul className="space-y-1 text-gray-600">
                  <li>• Use preset ranges for quick filtering</li>
                  <li>• Custom date ranges for specific periods</li>
                  <li>• Combine with other filters for targeted analysis</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Saved Searches</h4>
                <ul className="space-y-1 text-gray-600">
                  <li>• Save frequently used search criteria</li>
                  <li>• Quick access to important searches</li>
                  <li>• Track usage and optimize your workflow</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}