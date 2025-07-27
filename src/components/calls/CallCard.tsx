import React from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  Phone,
  Clock,
  User,
  Calendar,
  TrendingUp,
  TrendingDown,
  Minus,
  Play,
  MoreVertical
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'

interface CallCardProps {
  call: {
    id: string
    customerInfo: {
      caller_number: string
      callee_number: string
      call_direction: 'inbound' | 'outbound'
    }
    duration_seconds: number
    created_at: string
    status: 'uploaded' | 'processing' | 'transcribed' | 'audio_analyzed' | 'analyzed' | 'completed' | 'failed'
    sales_person_id: string
    analysis?: {
      overall_score: number
      customer_sentiment: {
        overall_sentiment: 'positive' | 'neutral' | 'negative'
      }
    }
  }
  salesPersonName?: string
  className?: string
}

const statusConfig = {
  uploaded: { label: 'Uploaded', color: 'bg-gray-100 text-gray-700' },
  processing: { label: 'Processing', color: 'bg-yellow-100 text-yellow-700' },
  transcribed: { label: 'Transcribed', color: 'bg-blue-100 text-blue-700' },
  audio_analyzed: { label: 'Audio Analyzed', color: 'bg-purple-100 text-purple-700' },
  analyzed: { label: 'Analyzed', color: 'bg-green-100 text-green-700' },
  completed: { label: 'Completed', color: 'bg-green-100 text-green-700' },
  failed: { label: 'Failed', color: 'bg-red-100 text-red-700' }
}

const sentimentConfig = {
  positive: { icon: TrendingUp, color: 'text-green-600' },
  neutral: { icon: Minus, color: 'text-gray-600' },
  negative: { icon: TrendingDown, color: 'text-red-600' }
}

export function CallCard({ call, salesPersonName, className }: CallCardProps) {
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

  const statusInfo = statusConfig[call.status]
  const sentiment = call.analysis?.customer_sentiment?.overall_sentiment
  const SentimentIcon = sentiment ? sentimentConfig[sentiment].icon : Minus

  return (
    <div
      className={cn(
        "bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow duration-200",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center",
            call.customerInfo.call_direction === 'inbound' 
              ? "bg-green-100 text-green-600" 
              : "bg-blue-100 text-blue-600"
          )}>
            <Phone className="w-5 h-5" />
          </div>
          
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-medium text-gray-900">
                {call.customerInfo.call_direction === 'inbound' 
                  ? call.customerInfo.caller_number 
                  : call.customerInfo.callee_number}
              </span>
              <Badge variant="outline" className="text-xs">
                {call.customerInfo.call_direction}
              </Badge>
            </div>
            <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <User className="w-4 h-4" />
                <span>{salesPersonName || 'Unknown'}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="w-4 h-4" />
                <span>{formatDate(call.created_at)}</span>
              </div>
            </div>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link to={`/calls/${call.id}`}>View Details</Link>
            </DropdownMenuItem>
            <DropdownMenuItem>Play Recording</DropdownMenuItem>
            <DropdownMenuItem>Download Report</DropdownMenuItem>
            <DropdownMenuItem className="text-red-600">Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Metrics Row */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1 text-sm text-gray-600">
            <Clock className="w-4 h-4" />
            <span>{formatDuration(call.duration_seconds)}</span>
          </div>
          
          {call.analysis && (
            <>
              <div className={cn(
                "flex items-center space-x-1 px-2 py-1 rounded-full text-sm font-medium",
                getScoreColor(call.analysis.overall_score)
              )}>
                <span>Score: {call.analysis.overall_score}/10</span>
              </div>
              
              <div className="flex items-center space-x-1">
                <SentimentIcon className={cn(
                  "w-4 h-4",
                  sentiment ? sentimentConfig[sentiment].color : 'text-gray-400'
                )} />
                <span className="text-sm text-gray-600 capitalize">
                  {sentiment || 'Unknown'}
                </span>
              </div>
            </>
          )}
        </div>

        <Badge className={statusInfo.color}>
          {statusInfo.label}
        </Badge>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center space-x-2">
        <Button asChild size="sm" className="flex-1">
          <Link to={`/calls/${call.id}`}>
            View Analysis
          </Link>
        </Button>
        
        <Button variant="outline" size="sm">
          <Play className="w-4 h-4 mr-1" />
          Play
        </Button>
      </div>

      {/* Processing Indicator */}
      {call.status === 'processing' && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-600">Processing call analysis...</span>
          </div>
          <div className="mt-2 w-full bg-gray-200 rounded-full h-1">
            <div className="bg-yellow-400 h-1 rounded-full animate-pulse" style={{ width: '60%' }}></div>
          </div>
        </div>
      )}
    </div>
  )
}