import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import {
  Play,
  Pause,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Activity,
  Zap,
  FileText,
  Mic,
  Brain,
  Lightbulb
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/components/ui/use-toast'
import { supabase } from '@/lib/supabase'

export interface ProcessingStep {
  id: string
  name: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  startTime?: string
  endTime?: string
  error?: string
  progress?: number
  metadata?: any
}

export interface ProcessingPipeline {
  callId: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  currentStep: number
  totalSteps: number
  steps: ProcessingStep[]
  startTime: string
  endTime?: string
  error?: string
}

interface ProcessingMonitorProps {
  callId: string
  onStatusChange?: (status: string) => void
  className?: string
}

const STEP_ICONS = {
  webhook: FileText,
  stt: Mic,
  audio_analysis: Activity,
  ai_analysis: Brain,
  recommendations: Lightbulb
}

const STEP_COLORS = {
  pending: 'text-gray-400',
  processing: 'text-blue-500',
  completed: 'text-green-500',
  failed: 'text-red-500'
}

export function ProcessingMonitor({ callId, onStatusChange, className }: ProcessingMonitorProps) {
  const [pipeline, setPipeline] = useState<ProcessingPipeline | null>(null)
  const [loading, setLoading] = useState(true)
  const [retrying, setRetrying] = useState(false)

  useEffect(() => {
    loadPipelineStatus()
    
    // Set up real-time subscription
    const subscription = supabase
      .channel(`processing_pipeline_${callId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'processing_pipelines',
          filter: `call_id=eq.${callId}`
        },
        (payload) => {
          console.log('Pipeline update:', payload)
          loadPipelineStatus()
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [callId])

  useEffect(() => {
    if (pipeline && onStatusChange) {
      onStatusChange(pipeline.status)
    }
  }, [pipeline?.status, onStatusChange])

  const loadPipelineStatus = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('orchestrate-processing', {
        body: {
          action: 'status',
          callId
        }
      })

      if (error) {
        throw error
      }

      if (data.success) {
        setPipeline(data.pipeline)
      }
    } catch (error) {
      console.error('Error loading pipeline status:', error)
      toast({
        title: "Error",
        description: "Failed to load processing status",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRetry = async () => {
    try {
      setRetrying(true)
      
      const { data, error } = await supabase.functions.invoke('orchestrate-processing', {
        body: {
          action: 'retry',
          callId
        }
      })

      if (error) {
        throw error
      }

      if (data.success) {
        setPipeline(data.pipeline)
        toast({
          title: "Success",
          description: "Processing retry started"
        })
      }
    } catch (error) {
      console.error('Error retrying processing:', error)
      toast({
        title: "Error",
        description: "Failed to retry processing",
        variant: "destructive"
      })
    } finally {
      setRetrying(false)
    }
  }

  const handleCancel = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('orchestrate-processing', {
        body: {
          action: 'cancel',
          callId
        }
      })

      if (error) {
        throw error
      }

      if (data.success) {
        await loadPipelineStatus()
        toast({
          title: "Success",
          description: "Processing cancelled"
        })
      }
    } catch (error) {
      console.error('Error cancelling processing:', error)
      toast({
        title: "Error",
        description: "Failed to cancel processing",
        variant: "destructive"
      })
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-gray-400" />
      case 'processing':
        return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-400" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline">Pending</Badge>
      case 'processing':
        return <Badge variant="default">Processing</Badge>
      case 'completed':
        return <Badge variant="default" className="bg-green-500">Completed</Badge>
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>
      default:
        return <Badge variant="outline">Unknown</Badge>
    }
  }

  const formatDuration = (startTime: string, endTime?: string) => {
    const start = new Date(startTime).getTime()
    const end = endTime ? new Date(endTime).getTime() : Date.now()
    const duration = Math.floor((end - start) / 1000)
    
    if (duration < 60) {
      return `${duration}s`
    } else if (duration < 3600) {
      return `${Math.floor(duration / 60)}m ${duration % 60}s`
    } else {
      const hours = Math.floor(duration / 3600)
      const minutes = Math.floor((duration % 3600) / 60)
      return `${hours}h ${minutes}m`
    }
  }

  const getProgressPercentage = () => {
    if (!pipeline) return 0
    if (pipeline.status === 'completed') return 100
    if (pipeline.status === 'failed') return 0
    
    return Math.floor((pipeline.currentStep / pipeline.totalSteps) * 100)
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-6 h-6 text-blue-500 animate-spin mr-2" />
            <span>Loading processing status...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!pipeline) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="text-center text-gray-500">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2" />
            <p>No processing pipeline found</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center space-x-2">
              <Zap className="w-5 h-5" />
              <span>Processing Pipeline</span>
            </CardTitle>
            <CardDescription>
              Step {pipeline.currentStep} of {pipeline.totalSteps}
            </CardDescription>
          </div>
          
          <div className="flex items-center space-x-2">
            {getStatusBadge(pipeline.status)}
            {pipeline.status === 'failed' && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRetry}
                disabled={retrying}
              >
                <RefreshCw className={cn("w-4 h-4 mr-1", retrying && "animate-spin")} />
                Retry
              </Button>
            )}
            {(pipeline.status === 'pending' || pipeline.status === 'processing') && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancel}
              >
                <XCircle className="w-4 h-4 mr-1" />
                Cancel
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Overall Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Overall Progress</span>
            <span>{getProgressPercentage()}%</span>
          </div>
          <Progress value={getProgressPercentage()} className="h-2" />
        </div>

        {/* Pipeline Info */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Started:</span>
            <div className="font-medium">
              {new Date(pipeline.startTime).toLocaleString()}
            </div>
          </div>
          
          <div>
            <span className="text-gray-500">Duration:</span>
            <div className="font-medium">
              {formatDuration(pipeline.startTime, pipeline.endTime)}
            </div>
          </div>
        </div>

        {/* Error Message */}
        {pipeline.error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-2 text-red-800">
              <AlertTriangle className="w-4 h-4" />
              <span className="font-medium">Error</span>
            </div>
            <p className="text-red-700 text-sm mt-1">{pipeline.error}</p>
          </div>
        )}

        {/* Processing Steps */}
        <div className="space-y-3">
          <h4 className="font-medium text-gray-900">Processing Steps</h4>
          
          {pipeline.steps.map((step, index) => {
            const StepIcon = STEP_ICONS[step.id as keyof typeof STEP_ICONS] || Activity
            const isActive = index + 1 === pipeline.currentStep && pipeline.status === 'processing'
            
            return (
              <div
                key={step.id}
                className={cn(
                  "flex items-center space-x-3 p-3 rounded-lg border",
                  isActive && "bg-blue-50 border-blue-200",
                  step.status === 'completed' && "bg-green-50 border-green-200",
                  step.status === 'failed' && "bg-red-50 border-red-200"
                )}
              >
                <div className="flex-shrink-0">
                  <StepIcon className={cn("w-5 h-5", STEP_COLORS[step.status])} />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-gray-900">{step.name}</p>
                    {getStatusIcon(step.status)}
                  </div>
                  
                  {step.startTime && (
                    <p className="text-sm text-gray-500">
                      {step.status === 'processing' && 'Started '}
                      {step.status === 'completed' && 'Completed in '}
                      {step.status === 'failed' && 'Failed after '}
                      {formatDuration(step.startTime, step.endTime)}
                    </p>
                  )}
                  
                  {step.error && (
                    <p className="text-sm text-red-600 mt-1">{step.error}</p>
                  )}
                  
                  {step.metadata && Object.keys(step.metadata).length > 0 && (
                    <div className="mt-2 text-xs text-gray-500">
                      {Object.entries(step.metadata).map(([key, value]) => (
                        <span key={key} className="mr-3">
                          {key}: {String(value)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Refresh Button */}
        <div className="pt-2 border-t">
          <Button
            variant="outline"
            size="sm"
            onClick={loadPipelineStatus}
            className="w-full"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh Status
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}