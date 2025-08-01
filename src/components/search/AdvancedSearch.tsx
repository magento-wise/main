import React, { useState, useEffect, useCallback } from 'react'
import { cn } from '@/lib/utils'
import {
  Search,
  Filter,
  Calendar,
  User,
  Star,
  Clock,
  TrendingUp,
  Settings,
  Save,
  X,
  ChevronDown,
  ChevronUp,
  Bookmark,
  RotateCcw
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Calendar as CalendarComponent } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
import { searchService, type SearchFilters, type SavedSearch } from '@/services/searchService'
import { toast } from '@/components/ui/use-toast'

interface AdvancedSearchProps {
  onSearch: (filters: SearchFilters) => void
  onFiltersChange?: (filters: SearchFilters) => void
  initialFilters?: SearchFilters
  className?: string
  compact?: boolean
}

const SCORE_RANGES = [
  { value: 'excellent', label: 'Excellent (8-10)', color: 'bg-green-100 text-green-800' },
  { value: 'good', label: 'Good (6-7)', color: 'bg-blue-100 text-blue-800' },
  { value: 'average', label: 'Average (4-5)', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'needs_improvement', label: 'Needs Improvement (1-3)', color: 'bg-red-100 text-red-800' }
]

const STATUS_OPTIONS = [
  { value: 'uploaded', label: 'Uploaded', color: 'bg-gray-100 text-gray-800' },
  { value: 'processing', label: 'Processing', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'transcribed', label: 'Transcribed', color: 'bg-blue-100 text-blue-800' },
  { value: 'audio_analyzed', label: 'Audio Analyzed', color: 'bg-purple-100 text-purple-800' },
  { value: 'analyzed', label: 'Analyzed', color: 'bg-green-100 text-green-800' },
  { value: 'completed', label: 'Completed', color: 'bg-green-100 text-green-800' },
  { value: 'failed', label: 'Failed', color: 'bg-red-100 text-red-800' }
]

const SENTIMENT_OPTIONS = [
  { value: 'positive', label: 'Positive', color: 'bg-green-100 text-green-800' },
  { value: 'neutral', label: 'Neutral', color: 'bg-gray-100 text-gray-800' },
  { value: 'negative', label: 'Negative', color: 'bg-red-100 text-red-800' }
]

const COMMON_TECHNIQUES = [
  'Open-Ended Questions',
  'Active Listening',
  'Value Proposition',
  'Social Proof',
  'Assumptive Close',
  'Trial Close',
  'SPIN Selling',
  'Challenger Sale'
]

const COMMON_OBJECTIONS = [
  'Price Objection',
  'Time Objection',
  'Authority Objection',
  'Need Objection',
  'Trust Objection',
  'Feature Objection'
]

export function AdvancedSearch({
  onSearch,
  onFiltersChange,
  initialFilters = {},
  className,
  compact = false
}: AdvancedSearchProps) {
  const [filters, setFilters] = useState<SearchFilters>(initialFilters)
  const [isExpanded, setIsExpanded] = useState(!compact)
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([])
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [saveSearchName, setSaveSearchName] = useState('')
  const [saveSearchDescription, setSaveSearchDescription] = useState('')

  // Load saved searches on mount
  useEffect(() => {
    loadSavedSearches()
  }, [])

  // Notify parent of filter changes
  useEffect(() => {
    onFiltersChange?.(filters)
  }, [filters, onFiltersChange])

  const loadSavedSearches = async () => {
    try {
      const searches = await searchService.getSavedSearches()
      setSavedSearches(searches)
    } catch (error) {
      console.error('Error loading saved searches:', error)
    }
  }

  const updateFilter = useCallback((key: keyof SearchFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }, [])

  const handleSearch = () => {
    onSearch(filters)
  }

  const handleReset = () => {
    setFilters({})
    onSearch({})
  }

  const handleSaveSearch = async () => {
    if (!saveSearchName.trim()) {
      toast({
        title: "Error",
        description: "Please enter a name for the saved search",
        variant: "destructive"
      })
      return
    }

    try {
      await searchService.saveSearch(saveSearchName, filters, saveSearchDescription)
      await loadSavedSearches()
      setShowSaveDialog(false)
      setSaveSearchName('')
      setSaveSearchDescription('')
      toast({
        title: "Success",
        description: "Search saved successfully"
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save search",
        variant: "destructive"
      })
    }
  }

  const handleLoadSavedSearch = async (savedSearch: SavedSearch) => {
    setFilters(savedSearch.filters)
    onSearch(savedSearch.filters)
    
    // Update usage statistics
    try {
      await searchService.updateSearchUsage(savedSearch.id)
      await loadSavedSearches()
    } catch (error) {
      console.error('Error updating search usage:', error)
    }
  }

  const handleDeleteSavedSearch = async (searchId: string) => {
    try {
      await searchService.deleteSavedSearch(searchId)
      await loadSavedSearches()
      toast({
        title: "Success",
        description: "Saved search deleted"
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete saved search",
        variant: "destructive"
      })
    }
  }

  const getActiveFiltersCount = () => {
    return Object.keys(filters).filter(key => {
      const value = filters[key as keyof SearchFilters]
      if (Array.isArray(value)) return value.length > 0
      if (typeof value === 'string') return value.length > 0
      if (typeof value === 'number') return true
      return false
    }).length
  }

  return (
    <div className={cn("bg-white border border-gray-200 rounded-lg", className)}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Search className="w-5 h-5 text-gray-600" />
            <h3 className="font-medium text-gray-900">Advanced Search</h3>
            {getActiveFiltersCount() > 0 && (
              <Badge variant="secondary">
                {getActiveFiltersCount()} filter{getActiveFiltersCount() !== 1 ? 's' : ''}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Saved Searches */}
            {savedSearches.length > 0 && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Bookmark className="w-4 h-4 mr-1" />
                    Saved
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80">
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Saved Searches</h4>
                    {savedSearches.map((search) => (
                      <div key={search.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                        <div className="flex-1 cursor-pointer" onClick={() => handleLoadSavedSearch(search)}>
                          <div className="font-medium text-sm">{search.name}</div>
                          {search.description && (
                            <div className="text-xs text-gray-500">{search.description}</div>
                          )}
                          <div className="text-xs text-gray-400">
                            Used {search.usage_count} times
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteSavedSearch(search.id)}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            )}

            {/* Save Current Search */}
            <Popover open={showSaveDialog} onOpenChange={setShowSaveDialog}>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  <Save className="w-4 h-4 mr-1" />
                  Save
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80">
                <div className="space-y-3">
                  <h4 className="font-medium text-sm">Save Search</h4>
                  <div>
                    <Label htmlFor="search-name">Name</Label>
                    <Input
                      id="search-name"
                      value={saveSearchName}
                      onChange={(e) => setSaveSearchName(e.target.value)}
                      placeholder="Enter search name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="search-description">Description (optional)</Label>
                    <Input
                      id="search-description"
                      value={saveSearchDescription}
                      onChange={(e) => setSaveSearchDescription(e.target.value)}
                      placeholder="Enter description"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button onClick={handleSaveSearch} size="sm">Save</Button>
                    <Button variant="outline" onClick={() => setShowSaveDialog(false)} size="sm">
                      Cancel
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>

            {/* Expand/Collapse */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        {/* Quick Search Bar */}
        <div className="mt-3 flex space-x-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search in transcriptions, customer info, recommendations..."
              value={filters.query || ''}
              onChange={(e) => updateFilter('query', e.target.value)}
              className="pl-10"
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <Button onClick={handleSearch}>
            Search
          </Button>
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="w-4 h-4 mr-1" />
            Reset
          </Button>
        </div>
      </div>

      {/* Advanced Filters */}
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleContent>
          <div className="p-4 space-y-6">
            {/* Date Filters */}
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-3 block">
                <Calendar className="w-4 h-4 inline mr-2" />
                Date Range
              </Label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Select
                  value={filters.dateRange || ''}
                  onValueChange={(value) => updateFilter('dateRange', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select range" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="today">Today</SelectItem>
                    <SelectItem value="yesterday">Yesterday</SelectItem>
                    <SelectItem value="last_7_days">Last 7 days</SelectItem>
                    <SelectItem value="last_30_days">Last 30 days</SelectItem>
                    <SelectItem value="last_90_days">Last 90 days</SelectItem>
                    <SelectItem value="custom">Custom range</SelectItem>
                  </SelectContent>
                </Select>
                
                {filters.dateRange === 'custom' && (
                  <>
                    <Input
                      type="date"
                      value={filters.dateFrom || ''}
                      onChange={(e) => updateFilter('dateFrom', e.target.value)}
                      placeholder="From date"
                    />
                    <Input
                      type="date"
                      value={filters.dateTo || ''}
                      onChange={(e) => updateFilter('dateTo', e.target.value)}
                      placeholder="To date"
                    />
                  </>
                )}
              </div>
            </div>

            {/* Score Filters */}
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-3 block">
                <Star className="w-4 h-4 inline mr-2" />
                Call Score
              </Label>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {SCORE_RANGES.map((range) => (
                    <Badge
                      key={range.value}
                      variant={filters.scoreRange === range.value ? "default" : "outline"}
                      className={cn(
                        "cursor-pointer",
                        filters.scoreRange === range.value && range.color
                      )}
                      onClick={() => updateFilter('scoreRange', 
                        filters.scoreRange === range.value ? undefined : range.value
                      )}
                    >
                      {range.label}
                    </Badge>
                  ))}
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-gray-500">Min Score</Label>
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      value={filters.minScore || ''}
                      onChange={(e) => updateFilter('minScore', e.target.value ? Number(e.target.value) : undefined)}
                      placeholder="1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-gray-500">Max Score</Label>
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      value={filters.maxScore || ''}
                      onChange={(e) => updateFilter('maxScore', e.target.value ? Number(e.target.value) : undefined)}
                      placeholder="10"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Status Filters */}
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-3 block">
                <Settings className="w-4 h-4 inline mr-2" />
                Processing Status
              </Label>
              <div className="flex flex-wrap gap-2">
                {STATUS_OPTIONS.map((status) => (
                  <Badge
                    key={status.value}
                    variant={filters.status?.includes(status.value as any) ? "default" : "outline"}
                    className={cn(
                      "cursor-pointer",
                      filters.status?.includes(status.value as any) && status.color
                    )}
                    onClick={() => {
                      const currentStatus = filters.status || []
                      const newStatus = currentStatus.includes(status.value as any)
                        ? currentStatus.filter(s => s !== status.value)
                        : [...currentStatus, status.value as any]
                      updateFilter('status', newStatus.length > 0 ? newStatus : undefined)
                    }}
                  >
                    {status.label}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Sentiment Filters */}
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-3 block">
                <TrendingUp className="w-4 h-4 inline mr-2" />
                Customer Sentiment
              </Label>
              <div className="flex flex-wrap gap-2">
                {SENTIMENT_OPTIONS.map((sentiment) => (
                  <Badge
                    key={sentiment.value}
                    variant={filters.customerSentiment?.includes(sentiment.value as any) ? "default" : "outline"}
                    className={cn(
                      "cursor-pointer",
                      filters.customerSentiment?.includes(sentiment.value as any) && sentiment.color
                    )}
                    onClick={() => {
                      const currentSentiment = filters.customerSentiment || []
                      const newSentiment = currentSentiment.includes(sentiment.value as any)
                        ? currentSentiment.filter(s => s !== sentiment.value)
                        : [...currentSentiment, sentiment.value as any]
                      updateFilter('customerSentiment', newSentiment.length > 0 ? newSentiment : undefined)
                    }}
                  >
                    {sentiment.label}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Duration Filters */}
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-3 block">
                <Clock className="w-4 h-4 inline mr-2" />
                Call Duration
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-gray-500">Min Duration (minutes)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={filters.minDuration ? Math.floor(filters.minDuration / 60) : ''}
                    onChange={(e) => updateFilter('minDuration', e.target.value ? Number(e.target.value) * 60 : undefined)}
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label className="text-xs text-gray-500">Max Duration (minutes)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={filters.maxDuration ? Math.floor(filters.maxDuration / 60) : ''}
                    onChange={(e) => updateFilter('maxDuration', e.target.value ? Number(e.target.value) * 60 : undefined)}
                    placeholder="120"
                  />
                </div>
              </div>
            </div>

            {/* Sales Techniques */}
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-3 block">
                Sales Techniques
              </Label>
              <div className="flex flex-wrap gap-2">
                {COMMON_TECHNIQUES.map((technique) => (
                  <Badge
                    key={technique}
                    variant={filters.salesTechniques?.includes(technique) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => {
                      const currentTechniques = filters.salesTechniques || []
                      const newTechniques = currentTechniques.includes(technique)
                        ? currentTechniques.filter(t => t !== technique)
                        : [...currentTechniques, technique]
                      updateFilter('salesTechniques', newTechniques.length > 0 ? newTechniques : undefined)
                    }}
                  >
                    {technique}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Objection Types */}
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-3 block">
                Objection Types
              </Label>
              <div className="flex flex-wrap gap-2">
                {COMMON_OBJECTIONS.map((objection) => (
                  <Badge
                    key={objection}
                    variant={filters.objectionTypes?.includes(objection) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => {
                      const currentObjections = filters.objectionTypes || []
                      const newObjections = currentObjections.includes(objection)
                        ? currentObjections.filter(o => o !== objection)
                        : [...currentObjections, objection]
                      updateFilter('objectionTypes', newObjections.length > 0 ? newObjections : undefined)
                    }}
                  >
                    {objection}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Call Direction */}
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-3 block">
                Call Direction
              </Label>
              <div className="flex space-x-4">
                <label className="flex items-center space-x-2">
                  <Checkbox
                    checked={filters.callDirection?.includes('inbound') || false}
                    onCheckedChange={(checked) => {
                      const currentDirection = filters.callDirection || []
                      const newDirection = checked
                        ? [...currentDirection.filter(d => d !== 'inbound'), 'inbound']
                        : currentDirection.filter(d => d !== 'inbound')
                      updateFilter('callDirection', newDirection.length > 0 ? newDirection : undefined)
                    }}
                  />
                  <span className="text-sm">Inbound</span>
                </label>
                <label className="flex items-center space-x-2">
                  <Checkbox
                    checked={filters.callDirection?.includes('outbound') || false}
                    onCheckedChange={(checked) => {
                      const currentDirection = filters.callDirection || []
                      const newDirection = checked
                        ? [...currentDirection.filter(d => d !== 'outbound'), 'outbound']
                        : currentDirection.filter(d => d !== 'outbound')
                      updateFilter('callDirection', newDirection.length > 0 ? newDirection : undefined)
                    }}
                  />
                  <span className="text-sm">Outbound</span>
                </label>
              </div>
            </div>

            {/* Sorting */}
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-3 block">
                Sort Results
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <Select
                  value={filters.sortBy || 'created_at'}
                  onValueChange={(value) => updateFilter('sortBy', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="created_at">Date Created</SelectItem>
                    <SelectItem value="duration_seconds">Duration</SelectItem>
                    <SelectItem value="overall_score">Score</SelectItem>
                    <SelectItem value="customer_sentiment">Sentiment</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select
                  value={filters.sortOrder || 'desc'}
                  onValueChange={(value) => updateFilter('sortOrder', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">Descending</SelectItem>
                    <SelectItem value="asc">Ascending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}