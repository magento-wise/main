import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  Search,
  Clock,
  User,
  Calendar,
  Star,
  TrendingUp,
  TrendingDown,
  Minus,
  Play,
  FileText,
  MessageSquare,
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  Grid,
  List,
  Filter
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CallCard } from '@/components/calls/CallCard'
import { HighlightedText, SearchSnippet } from '@/components/ui/highlighted-text'
import { type SearchResult, type SearchResponse, type SearchFilters } from '@/services/searchService'

interface SearchResultsProps {
  searchResponse: SearchResponse | null
  loading: boolean
  onPageChange: (page: number) => void
  onFiltersChange: (filters: SearchFilters) => void
  className?: string
}

import { HighlightedText, SearchSnippet } from '@/components/ui/highlighted-text'

function SearchResultCard({ result }: { result: SearchResult }) {
  const [showDetails, setShowDetails] = useState(false)

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-green-600 bg-green-50'
    if (score >= 6) return 'text-yellow-600 bg-yellow-50'
    return 'text-red-600 bg-red-50'
  }

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return <TrendingUp className="w-4 h-4 text-green-600" />
      case 'negative': return <TrendingDown className="w-4 h-4 text-red-600" />
      default: return <Minus className="w-4 h-4 text-gray-600" />
    }
  }

  const getHighlightSnippets = (field: string) => {
    const highlight = result.highlights?.find(h => h.field === field)
    return highlight?.matches || []
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <MessageSquare className="w-5 h-5 text-blue-600" />
          </div>
          
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-medium text-gray-900">
                {result.customer_info?.caller_number || 'Unknown Customer'}
              </span>
              <Badge variant="outline" className="text-xs">
                {result.customer_info?.call_direction || 'unknown'}
              </Badge>
            </div>
            <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <Calendar className="w-4 h-4" />
                <span>{formatDate(result.created_at)}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Clock className="w-4 h-4" />
                <span>{formatDuration(result.duration_seconds)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {result.analysis?.overall_score && (
            <div className={cn(
              "flex items-center space-x-1 px-2 py-1 rounded-full text-sm font-medium",
              getScoreColor(result.analysis.overall_score)
            )}>
              <Star className="w-3 h-3" />
              <span>{result.analysis.overall_score}/10</span>
            </div>
          )}
          
          {result.analysis?.customer_sentiment && (
            <div className="flex items-center space-x-1">
              {getSentimentIcon(result.analysis.customer_sentiment.overall_sentiment)}
            </div>
          )}
        </div>
      </div>

      {/* Search Highlights */}
      {result.highlights && result.highlights.length > 0 && (
        <div className="mb-3 space-y-2">
          {result.highlights.map((highlight, index) => (
            <div key={index} className="bg-gray-50 rounded p-2">
              <div className="text-xs text-gray-500 mb-1 capitalize">
                Found in {highlight.field.replace('_', ' ')}:
              </div>
              <div className="text-sm text-gray-700">
                {highlight.matches.slice(0, 2).map((match, matchIndex) => (
                  <div key={matchIndex} className="mb-1">
                    <SearchSnippet 
                      text={match} 
                      searchTerms={highlight.matches}
                      maxLength={150}
                    />
                  </div>
                ))}
                {highlight.matches.length > 2 && (
                  <div className="text-xs text-gray-500">
                    +{highlight.matches.length - 2} more matches
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Techniques and Objections */}
      {(result.analysis?.sales_techniques?.length > 0 || result.analysis?.objection_handling?.length > 0) && (
        <div className="mb-3 flex flex-wrap gap-1">
          {result.analysis.sales_techniques?.slice(0, 3).map((technique: any, index: number) => (
            <Badge key={index} variant="outline" className="text-xs bg-blue-50 text-blue-700">
              {technique.technique}
            </Badge>
          ))}
          {result.analysis.objection_handling?.slice(0, 2).map((objection: any, index: number) => (
            <Badge key={index} variant="outline" className="text-xs bg-orange-50 text-orange-700">
              {objection.objection_type}
            </Badge>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button asChild size="sm">
            <Link to={`/calls/${result.id}`}>
              <FileText className="w-4 h-4 mr-1" />
              View Analysis
            </Link>
          </Button>
          
          <Button variant="outline" size="sm">
            <Play className="w-4 h-4 mr-1" />
            Play
          </Button>
        </div>

        <Badge variant="outline" className={cn(
          "text-xs",
          result.status === 'completed' ? 'bg-green-50 text-green-700' :
          result.status === 'processing' ? 'bg-yellow-50 text-yellow-700' :
          result.status === 'failed' ? 'bg-red-50 text-red-700' :
          'bg-gray-50 text-gray-700'
        )}>
          {result.status}
        </Badge>
      </div>
    </div>
  )
}

export function SearchResults({
  searchResponse,
  loading,
  onPageChange,
  onFiltersChange,
  className
}: SearchResultsProps) {
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [resultsPerPage, setResultsPerPage] = useState(20)

  if (loading) {
    return (
      <div className={cn("space-y-4", className)}>
        {/* Loading skeleton */}
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="animate-pulse">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-32"></div>
                  <div className="h-3 bg-gray-200 rounded w-24"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 rounded w-full"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (!searchResponse) {
    return (
      <div className={cn("text-center py-12", className)}>
        <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Start Your Search
        </h3>
        <p className="text-gray-600">
          Use the search filters above to find specific calls and conversations.
        </p>
      </div>
    )
  }

  if (searchResponse.results.length === 0) {
    return (
      <div className={cn("text-center py-12", className)}>
        <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No Results Found
        </h3>
        <p className="text-gray-600 mb-4">
          Try adjusting your search criteria or filters to find what you're looking for.
        </p>
        {searchResponse.suggestions && searchResponse.suggestions.length > 0 && (
          <div>
            <p className="text-sm text-gray-500 mb-2">Try searching for:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {searchResponse.suggestions.map((suggestion, index) => (
                <Badge
                  key={index}
                  variant="outline"
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => onFiltersChange({ query: suggestion })}
                >
                  {suggestion}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  const { results, total, page, totalPages, searchTime } = searchResponse

  return (
    <div className={cn("space-y-4", className)}>
      {/* Results Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Search Results
            </h3>
            <p className="text-sm text-gray-600">
              Found {total.toLocaleString()} results in {searchTime}ms
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* Results per page */}
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Show:</span>
            <Select
              value={resultsPerPage.toString()}
              onValueChange={(value) => {
                setResultsPerPage(Number(value))
                onFiltersChange({ ...searchResponse.filters, limit: Number(value) })
              }}
            >
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* View mode toggle */}
          <div className="flex border border-gray-200 rounded">
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
              className="rounded-r-none"
            >
              <List className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className="rounded-l-none"
            >
              <Grid className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className={cn(
        viewMode === 'grid' 
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          : "space-y-4"
      )}>
        {results.map((result) => (
          viewMode === 'list' ? (
            <SearchResultCard key={result.id} result={result} />
          ) : (
            <CallCard
              key={result.id}
              call={result}
              salesPersonName={result.sales_person_id}
              className={viewMode === 'list' ? 'hover:bg-gray-50' : ''}
            />
          )
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 pt-4">
          <div className="text-sm text-gray-600">
            Showing {((page - 1) * resultsPerPage) + 1} to {Math.min(page * resultsPerPage, total)} of {total} results
          </div>
          
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>
            
            {/* Page numbers */}
            <div className="flex space-x-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pageNum = Math.max(1, Math.min(totalPages - 4, page - 2)) + i
                return (
                  <Button
                    key={pageNum}
                    variant={pageNum === page ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => onPageChange(pageNum)}
                    className="w-8 h-8 p-0"
                  >
                    {pageNum}
                  </Button>
                )
              })}
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}