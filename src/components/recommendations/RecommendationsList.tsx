import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import {
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Lightbulb,
  Target,
  MessageSquare,
  TrendingUp,
  Users,
  Star,
  RefreshCw,
  BookmarkPlus,
  Share2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { recommendationsService, type Recommendation } from '@/services/recommendationsService'
import { toast } from '@/components/ui/use-toast'

interface RecommendationsListProps {
  callId?: string
  recommendations?: Recommendation[]
  className?: string
  showPriorityFilter?: boolean
  showCategoryFilter?: boolean
  showActions?: boolean
  onJumpToTimestamp?: (timestamp: number) => void
}

const priorityConfig = {
  high: {
    label: 'High Priority',
    color: 'bg-red-100 text-red-700 border-red-200',
    icon: AlertCircle
  },
  medium: {
    label: 'Medium Priority',
    color: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    icon: Clock
  },
  low: {
    label: 'Low Priority',
    color: 'bg-green-100 text-green-700 border-green-200',
    icon: CheckCircle
  }
}

const categoryConfig = {
  technique: {
    label: 'Sales Technique',
    color: 'bg-blue-100 text-blue-700',
    icon: Target
  },
  objection_handling: {
    label: 'Objection Handling',
    color: 'bg-purple-100 text-purple-700',
    icon: MessageSquare
  },
  communication: {
    label: 'Communication',
    color: 'bg-green-100 text-green-700',
    icon: Users
  },
  closing: {
    label: 'Closing',
    color: 'bg-orange-100 text-orange-700',
    icon: TrendingUp
  },
  discovery: {
    label: 'Discovery',
    color: 'bg-indigo-100 text-indigo-700',
    icon: Lightbulb
  }
}

export function RecommendationsList({
  callId,
  recommendations: propRecommendations,
  className,
  showPriorityFilter = true,
  showCategoryFilter = true,
  showActions = true,
  onJumpToTimestamp
}: RecommendationsListProps) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>(propRecommendations || [])
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [loading, setLoading] = useState(false)
  const [completedRecommendations, setCompletedRecommendations] = useState<string[]>([])

  // Load recommendations if callId is provided but no recommendations prop
  useEffect(() => {
    if (callId && !propRecommendations) {
      loadRecommendations()
    }
  }, [callId, propRecommendations])

  const loadRecommendations = async () => {
    if (!callId) return
    
    try {
      setLoading(true)
      const data = await recommendationsService.getCallRecommendations(callId)
      if (data) {
        setRecommendations(data.recommendations)
      }
    } catch (error) {
      console.error('Error loading recommendations:', error)
      toast({
        title: "Error",
        description: "Failed to load recommendations",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const generateRecommendations = async () => {
    if (!callId) return
    
    try {
      setLoading(true)
      const response = await recommendationsService.generateRecommendations({ callId })
      setRecommendations(response.recommendations)
      toast({
        title: "Success",
        description: `Generated ${response.recommendations.length} recommendations`,
      })
    } catch (error) {
      console.error('Error generating recommendations:', error)
      toast({
        title: "Error",
        description: "Failed to generate recommendations",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const markRecommendationComplete = async (recommendationId: string) => {
    if (!callId) return
    
    try {
      await recommendationsService.markRecommendationCompleted(callId, recommendationId)
      setCompletedRecommendations(prev => [...prev, recommendationId])
      toast({
        title: "Success",
        description: "Recommendation marked as complete",
      })
    } catch (error) {
      console.error('Error marking recommendation complete:', error)
      toast({
        title: "Error",
        description: "Failed to mark recommendation as complete",
        variant: "destructive"
      })
    }
  }

  const toggleExpanded = (id: string) => {
    const newExpanded = new Set(expandedItems)
    if (newExpanded.has(id)) {
      newExpanded.delete(id)
    } else {
      newExpanded.add(id)
    }
    setExpandedItems(newExpanded)
  }

  const filteredRecommendations = recommendations.filter(rec => {
    const priorityMatch = priorityFilter === 'all' || rec.priority === priorityFilter
    const categoryMatch = categoryFilter === 'all' || rec.category === categoryFilter
    return priorityMatch && categoryMatch
  })

  const formatTimestamp = (seconds?: number) => {
    if (!seconds) return null
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const getImpactStars = (score: number) => {
    const stars = Math.round(score * 5)
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={cn(
          "w-4 h-4",
          i < stars ? "text-yellow-400 fill-current" : "text-gray-300"
        )}
      />
    ))
  }

  if (loading) {
    return (
      <div className={cn("text-center py-8", className)}>
        <RefreshCw className="w-8 h-8 text-blue-500 mx-auto mb-4 animate-spin" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          {recommendations.length === 0 ? 'Generating Recommendations...' : 'Loading...'}
        </h3>
        <p className="text-gray-600">
          Please wait while we analyze your call and generate personalized recommendations.
        </p>
      </div>
    )
  }

  if (recommendations.length === 0) {
    return (
      <div className={cn("text-center py-8", className)}>
        <Lightbulb className="w-12 h-12 text-blue-500 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          No Recommendations Yet
        </h3>
        <p className="text-gray-600 mb-4">
          Generate personalized recommendations based on your call analysis.
        </p>
        {callId && (
          <Button onClick={generateRecommendations} disabled={loading}>
            <RefreshCw className={cn("w-4 h-4 mr-2", loading && "animate-spin")} />
            Generate Recommendations
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      {callId && recommendations.length > 0 && (
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Recommendations</h3>
            <p className="text-sm text-gray-600">
              {recommendations.length} personalized suggestions to improve your sales performance
            </p>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={generateRecommendations}
            disabled={loading}
          >
            <RefreshCw className={cn("w-4 h-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
        </div>
      )}

      {/* Filters */}
      {(showPriorityFilter || showCategoryFilter) && (
        <div className="flex flex-wrap gap-2 p-4 bg-gray-50 rounded-lg">
          {showPriorityFilter && (
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Priority:</span>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1"
              >
                <option value="all">All</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          )}

          {showCategoryFilter && (
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Category:</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1"
              >
                <option value="all">All</option>
                <option value="technique">Sales Technique</option>
                <option value="objection_handling">Objection Handling</option>
                <option value="communication">Communication</option>
                <option value="closing">Closing</option>
                <option value="discovery">Discovery</option>
              </select>
            </div>
          )}
        </div>
      )}

      {/* Recommendations List */}
      <div className="space-y-3">
        {filteredRecommendations.map((recommendation) => {
          const isExpanded = expandedItems.has(recommendation.id)
          const priorityInfo = priorityConfig[recommendation.priority]
          const categoryInfo = categoryConfig[recommendation.category]
          const PriorityIcon = priorityInfo.icon
          const CategoryIcon = categoryInfo.icon

          return (
            <Collapsible
              key={recommendation.id}
              open={isExpanded}
              onOpenChange={() => toggleExpanded(recommendation.id)}
            >
              <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                {/* Header */}
                <CollapsibleTrigger asChild>
                  <div className="p-4 cursor-pointer hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <CategoryIcon className="w-5 h-5 text-gray-600" />
                          <h3 className="font-medium text-gray-900">
                            {recommendation.title}
                          </h3>
                          {recommendation.related_timestamp && (
                            <Badge variant="outline" className="text-xs">
                              {formatTimestamp(recommendation.related_timestamp)}
                            </Badge>
                          )}
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-3">
                          {recommendation.description}
                        </p>
                        
                        <div className="flex items-center space-x-4">
                          <Badge className={priorityInfo.color}>
                            <PriorityIcon className="w-3 h-3 mr-1" />
                            {priorityInfo.label}
                          </Badge>
                          
                          <Badge variant="outline" className={categoryInfo.color}>
                            {categoryInfo.label}
                          </Badge>
                          
                          <div className="flex items-center space-x-1">
                            <span className="text-xs text-gray-500">Impact:</span>
                            <div className="flex space-x-0.5">
                              {getImpactStars(recommendation.impact_score)}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <Button variant="ghost" size="sm">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </CollapsibleTrigger>

                {/* Expanded Content */}
                <CollapsibleContent>
                  <div className="px-4 pb-4 border-t border-gray-100">
                    {/* Specific Example */}
                    {recommendation.specific_example && (
                      <div className="mb-4">
                        <h4 className="text-sm font-medium text-gray-900 mb-2">
                          Specific Example:
                        </h4>
                        <div className="bg-gray-50 rounded p-3 text-sm text-gray-700 italic">
                          "{recommendation.specific_example}"
                        </div>
                      </div>
                    )}

                    {/* Suggested Improvement */}
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">
                        Suggested Improvement:
                      </h4>
                      <p className="text-sm text-gray-700">
                        {recommendation.suggested_improvement}
                      </p>
                    </div>

                    {/* Actionable Steps */}
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">
                        Action Steps:
                      </h4>
                      <ul className="space-y-2">
                        {recommendation.actionable_steps.map((step, index) => (
                          <li key={index} className="flex items-start space-x-2">
                            <span className="flex-shrink-0 w-5 h-5 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium mt-0.5">
                              {index + 1}
                            </span>
                            <span className="text-sm text-gray-700">{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Action Buttons */}
                    {showActions && (
                      <div className="flex space-x-2 pt-2 border-t border-gray-100">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => markRecommendationComplete(recommendation.id)}
                          disabled={completedRecommendations.includes(recommendation.id)}
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          {completedRecommendations.includes(recommendation.id) ? 'Completed' : 'Mark as Done'}
                        </Button>
                        <Button size="sm" variant="outline">
                          <BookmarkPlus className="w-4 h-4 mr-1" />
                          Save for Later
                        </Button>
                        <Button size="sm" variant="outline">
                          <Share2 className="w-4 h-4 mr-1" />
                          Share
                        </Button>
                        {recommendation.related_timestamp && onJumpToTimestamp && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => onJumpToTimestamp(recommendation.related_timestamp!)}
                          >
                            Jump to Time
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          )
        })}
      </div>

      {/* Summary */}
      {filteredRecommendations.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <Lightbulb className="w-5 h-5 text-blue-600" />
            <h4 className="font-medium text-blue-900">Quick Summary</h4>
          </div>
          <p className="text-sm text-blue-800">
            You have {filteredRecommendations.length} recommendations to review. 
            Focus on the {filteredRecommendations.filter(r => r.priority === 'high').length} high-priority items first 
            for maximum impact on your sales performance.
          </p>
        </div>
      )}
    </div>
  )
}