import React from 'react'
import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus, Info } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface ScoreDisplayProps {
  score: number
  maxScore?: number
  label?: string
  size?: 'sm' | 'md' | 'lg'
  showTrend?: boolean
  previousScore?: number
  description?: string
  className?: string
}

export function ScoreDisplay({
  score,
  maxScore = 10,
  label,
  size = 'md',
  showTrend = false,
  previousScore,
  description,
  className
}: ScoreDisplayProps) {
  const percentage = (score / maxScore) * 100
  const trend = previousScore ? score - previousScore : 0

  const getScoreColor = (score: number, maxScore: number) => {
    const percentage = (score / maxScore) * 100
    if (percentage >= 80) return 'text-green-600'
    if (percentage >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getScoreBackground = (score: number, maxScore: number) => {
    const percentage = (score / maxScore) * 100
    if (percentage >= 80) return 'bg-green-50 border-green-200'
    if (percentage >= 60) return 'bg-yellow-50 border-yellow-200'
    return 'bg-red-50 border-red-200'
  }

  const getProgressColor = (score: number, maxScore: number) => {
    const percentage = (score / maxScore) * 100
    if (percentage >= 80) return 'bg-green-500'
    if (percentage >= 60) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const getTrendIcon = () => {
    if (trend > 0) return <TrendingUp className="w-4 h-4 text-green-600" />
    if (trend < 0) return <TrendingDown className="w-4 h-4 text-red-600" />
    return <Minus className="w-4 h-4 text-gray-400" />
  }

  const sizeClasses = {
    sm: {
      container: 'p-3',
      score: 'text-2xl',
      label: 'text-sm',
      progress: 'h-1.5'
    },
    md: {
      container: 'p-4',
      score: 'text-3xl',
      label: 'text-base',
      progress: 'h-2'
    },
    lg: {
      container: 'p-6',
      score: 'text-4xl',
      label: 'text-lg',
      progress: 'h-3'
    }
  }

  const classes = sizeClasses[size]

  return (
    <TooltipProvider>
      <div
        className={cn(
          "rounded-lg border transition-all duration-200",
          getScoreBackground(score, maxScore),
          classes.container,
          className
        )}
      >
        {/* Header with label and info */}
        {label && (
          <div className="flex items-center justify-between mb-2">
            <span className={cn("font-medium text-gray-700", classes.label)}>
              {label}
            </span>
            {description && (
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">{description}</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        )}

        {/* Score Display */}
        <div className="flex items-center justify-between">
          <div className="flex items-baseline space-x-1">
            <span
              className={cn(
                "font-bold",
                getScoreColor(score, maxScore),
                classes.score
              )}
            >
              {score.toFixed(1)}
            </span>
            <span className="text-gray-500 text-sm">/ {maxScore}</span>
          </div>

          {/* Trend Indicator */}
          {showTrend && previousScore !== undefined && (
            <div className="flex items-center space-x-1">
              {getTrendIcon()}
              <span
                className={cn(
                  "text-sm font-medium",
                  trend > 0 ? "text-green-600" : trend < 0 ? "text-red-600" : "text-gray-400"
                )}
              >
                {trend > 0 ? '+' : ''}{trend.toFixed(1)}
              </span>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mt-3">
          <div className={cn("w-full bg-gray-200 rounded-full", classes.progress)}>
            <div
              className={cn(
                "rounded-full transition-all duration-500 ease-out",
                getProgressColor(score, maxScore),
                classes.progress
              )}
              style={{ width: `${Math.min(percentage, 100)}%` }}
            />
          </div>
        </div>

        {/* Percentage Display */}
        <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
          <span>{percentage.toFixed(0)}%</span>
          <span>
            {percentage >= 80 ? 'Excellent' : 
             percentage >= 60 ? 'Good' : 
             percentage >= 40 ? 'Average' : 'Needs Improvement'}
          </span>
        </div>
      </div>
    </TooltipProvider>
  )
}

// Circular Score Display Variant
interface CircularScoreProps {
  score: number
  maxScore?: number
  size?: number
  strokeWidth?: number
  label?: string
  className?: string
}

export function CircularScore({
  score,
  maxScore = 10,
  size = 120,
  strokeWidth = 8,
  label,
  className
}: CircularScoreProps) {
  const percentage = (score / maxScore) * 100
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const strokeDasharray = circumference
  const strokeDashoffset = circumference - (percentage / 100) * circumference

  const getStrokeColor = (score: number, maxScore: number) => {
    const percentage = (score / maxScore) * 100
    if (percentage >= 80) return '#10b981' // green-500
    if (percentage >= 60) return '#f59e0b' // yellow-500
    return '#ef4444' // red-500
  }

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <div className="relative">
        <svg
          width={size}
          height={size}
          className="transform -rotate-90"
        >
          {/* Background Circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#e5e7eb"
            strokeWidth={strokeWidth}
            fill="none"
          />
          
          {/* Progress Circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={getStrokeColor(score, maxScore)}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        
        {/* Score Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-gray-900">
            {score.toFixed(1)}
          </span>
          <span className="text-sm text-gray-500">/ {maxScore}</span>
        </div>
      </div>
      
      {label && (
        <span className="mt-2 text-sm font-medium text-gray-700 text-center">
          {label}
        </span>
      )}
    </div>
  )
}