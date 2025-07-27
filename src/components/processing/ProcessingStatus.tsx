import React from 'react'
import { cn } from '@/lib/utils'
import {
  Upload,
  FileText,
  AudioWaveform,
  Brain,
  Lightbulb,
  CheckCircle,
  XCircle,
  Loader2,
  Clock
} from 'lucide-react'
import { Progress } from '@/components/ui/progress'

interface ProcessingStep {
  id: string
  name: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress?: number
  estimatedTime?: string
  error?: string
}

interface ProcessingStatusProps {
  callId: string
  currentStep?: string
  steps?: ProcessingStep[]
  className?: string
  compact?: boolean
}

const defaultSteps: ProcessingStep[] = [
  {
    id: 'upload',
    name: 'File Upload',
    description: 'Uploading and validating audio file',
    icon: Upload,
    status: 'completed'
  },
  {
    id: 'transcription',
    name: 'Speech-to-Text',
    description: 'Converting audio to text with speaker identification',
    icon: FileText,
    status: 'processing',
    progress: 65,
    estimatedTime: '2 min remaining'
  },
  {
    id: 'audio_analysis',
    name: 'Audio Analysis',
    description: 'Analyzing tone, emotions, and speech patterns',
    icon: AudioWaveform,
    status: 'pending',
    estimatedTime: '1 min'
  },
  {
    id: 'ai_analysis',
    name: 'AI Analysis',
    description: 'Identifying sales techniques and conversation insights',
    icon: Brain,
    status: 'pending',
    estimatedTime: '30 sec'
  },
  {
    id: 'recommendations',
    name: 'Recommendations',
    description: 'Generating personalized improvement suggestions',
    icon: Lightbulb,
    status: 'pending',
    estimatedTime: '15 sec'
  }
]

export function ProcessingStatus({
  callId,
  currentStep,
  steps = defaultSteps,
  className,
  compact = false
}: ProcessingStatusProps) {
  const getStepIcon = (step: ProcessingStep) => {
    const IconComponent = step.icon

    switch (step.status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-600" />
      case 'processing':
        return <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
      default:
        return <IconComponent className="w-5 h-5 text-gray-400" />
    }
  }

  const getStepStatus = (step: ProcessingStep) => {
    switch (step.status) {
      case 'completed':
        return 'text-green-600'
      case 'failed':
        return 'text-red-600'
      case 'processing':
        return 'text-blue-600'
      default:
        return 'text-gray-500'
    }
  }

  const getOverallProgress = () => {
    const completedSteps = steps.filter(s => s.status === 'completed').length
    const processingStep = steps.find(s => s.status === 'processing')
    const processingProgress = processingStep?.progress || 0
    
    return ((completedSteps + (processingProgress / 100)) / steps.length) * 100
  }

  const getCurrentStepInfo = () => {
    const processingStep = steps.find(s => s.status === 'processing')
    if (processingStep) {
      return {
        name: processingStep.name,
        description: processingStep.description,
        estimatedTime: processingStep.estimatedTime
      }
    }
    
    const nextStep = steps.find(s => s.status === 'pending')
    if (nextStep) {
      return {
        name: 'Waiting',
        description: `Next: ${nextStep.name}`,
        estimatedTime: nextStep.estimatedTime
      }
    }
    
    return {
      name: 'Completed',
      description: 'All processing steps finished',
      estimatedTime: null
    }
  }

  const currentInfo = getCurrentStepInfo()
  const overallProgress = getOverallProgress()
  const hasErrors = steps.some(s => s.status === 'failed')

  if (compact) {
    return (
      <div className={cn("bg-white border border-gray-200 rounded-lg p-4", className)}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
            <span className="text-sm font-medium text-gray-900">
              {currentInfo.name}
            </span>
          </div>
          <span className="text-xs text-gray-500">
            {Math.round(overallProgress)}%
          </span>
        </div>
        
        <Progress value={overallProgress} className="mb-2" />
        
        <div className="flex justify-between items-center text-xs text-gray-500">
          <span>{currentInfo.description}</span>
          {currentInfo.estimatedTime && (
            <span className="flex items-center space-x-1">
              <Clock className="w-3 h-3" />
              <span>{currentInfo.estimatedTime}</span>
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={cn("bg-white border border-gray-200 rounded-lg", className)}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">
            Processing Status
          </h3>
          <div className="flex items-center space-x-2">
            {hasErrors ? (
              <span className="text-sm text-red-600 font-medium">Error</span>
            ) : (
              <span className="text-sm text-gray-500">
                {Math.round(overallProgress)}% Complete
              </span>
            )}
          </div>
        </div>
        
        <div className="mt-3">
          <Progress value={overallProgress} className="mb-2" />
          <div className="flex justify-between items-center text-sm text-gray-600">
            <span>{currentInfo.description}</span>
            {currentInfo.estimatedTime && (
              <span className="flex items-center space-x-1">
                <Clock className="w-4 h-4" />
                <span>{currentInfo.estimatedTime}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Steps */}
      <div className="p-4">
        <div className="space-y-4">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-start space-x-3">
              {/* Step Icon */}
              <div className="flex-shrink-0 mt-1">
                {getStepIcon(step)}
              </div>

              {/* Step Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className={cn("text-sm font-medium", getStepStatus(step))}>
                    {step.name}
                  </h4>
                  {step.estimatedTime && step.status === 'pending' && (
                    <span className="text-xs text-gray-500">
                      ~{step.estimatedTime}
                    </span>
                  )}
                </div>
                
                <p className="text-sm text-gray-600 mt-1">
                  {step.description}
                </p>

                {/* Progress Bar for Current Step */}
                {step.status === 'processing' && step.progress !== undefined && (
                  <div className="mt-2">
                    <Progress value={step.progress} className="h-1" />
                    <div className="flex justify-between items-center mt-1 text-xs text-gray-500">
                      <span>{step.progress}%</span>
                      {step.estimatedTime && (
                        <span>{step.estimatedTime}</span>
                      )}
                    </div>
                  </div>
                )}

                {/* Error Message */}
                {step.status === 'failed' && step.error && (
                  <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                    {step.error}
                  </div>
                )}
              </div>

              {/* Connection Line */}
              {index < steps.length - 1 && (
                <div className="absolute left-6 mt-8 w-px h-6 bg-gray-200" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 rounded-b-lg">
        <div className="flex justify-between items-center">
          <span className="text-xs text-gray-500">
            Call ID: {callId}
          </span>
          <div className="flex space-x-2">
            {hasErrors && (
              <button className="text-xs text-blue-600 hover:text-blue-800">
                Retry Failed Steps
              </button>
            )}
            <button className="text-xs text-gray-600 hover:text-gray-800">
              View Details
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Real-time Processing Status Hook
export function useProcessingStatus(callId: string) {
  const [steps, setSteps] = React.useState<ProcessingStep[]>(defaultSteps)
  const [isComplete, setIsComplete] = React.useState(false)

  React.useEffect(() => {
    // This would connect to real-time updates from Supabase
    // For now, we'll simulate progress
    const interval = setInterval(() => {
      setSteps(prevSteps => {
        const newSteps = [...prevSteps]
        const processingStep = newSteps.find(s => s.status === 'processing')
        
        if (processingStep && processingStep.progress !== undefined) {
          processingStep.progress = Math.min(100, processingStep.progress + 10)
          
          if (processingStep.progress >= 100) {
            processingStep.status = 'completed'
            
            // Start next step
            const currentIndex = newSteps.findIndex(s => s.id === processingStep.id)
            if (currentIndex < newSteps.length - 1) {
              newSteps[currentIndex + 1].status = 'processing'
              newSteps[currentIndex + 1].progress = 0
            } else {
              setIsComplete(true)
            }
          }
        }
        
        return newSteps
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [callId])

  return { steps, isComplete }
}