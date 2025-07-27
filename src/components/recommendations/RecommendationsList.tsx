import React, { useState } from 'react'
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
  Star
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'

interface Recommendation {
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

interface RecommendationsListProps {
  recommendations: Recommendation[]
  className?: string
  showPriorityFilter?: boolean
  showCategoryFilter?: boolean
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
  recommendations,
  className,
  showPriorityFilter = true,
  showCategoryFilter = true
}: RecommendationsListProps) {
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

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

  if (recommendations.length === 0) {
    return (
      <div className={cn("text-center py-8", className)}>
        <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Great Job!
        </h3>
        <p className="text-gray-600">
          No specific recommendations at this time. Keep up the excellent work!
        </p>
      </div>
    )
  }

  return (
    <div className={cn("space-y-4", className)}>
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
                    <div className="flex space-x-2 pt-2 border-t border-gray-100">
                      <Button size="sm" variant="outline">
                        Mark as Done
                      </Button>
                      <Button size="sm" variant="outline">
                        Save for Later
                      </Button>
                      <Button size="sm" variant="outline">
                        Share
                      </Button>
                    </div>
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