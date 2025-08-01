import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import {
  Activity,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  TrendingUp,
  Users,
  Zap,
  AlertTriangle,
  Play,
  Pause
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/components/ui/use-toast'
import { supabase } from '@/lib/supabase'
import { ProcessingPipeline } from './ProcessingMonitor'

interface ProcessingStats {
  total: number
  pending: number
  processing: number
  completed: number
  failed: number
  averageProcessingTime: number
  successRate: number
}

interface ProcessingDashboardProps {
  className?: string
}

export function ProcessingDashboard({ className }: ProcessingDashboardProps) {
  const [pipelines, setPipelines] = useState<ProcessingPipeline[]>([])
  const [stats, setStats] = useState<ProcessingStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [monitoring, setMonitoring] = useState(false)

  useEffect(() => {
    loadData()
    
    // Set up real-time subscription for pipeline updates
    const subscription = supabase
      .channel('processing_pipelines_dashboard')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'processing_pipelines'
        },
        () => {
          loadData()
        }
      )
      .subscribe()

    // Auto-refresh every 30 seconds
    const interval = setInterval(loadData, 30000)

    return () => {
      subscription.unsubscribe()
      clearInterval(interval)
    }
  }, [])

  const loadData = async () => {
    try {
      // Load active pipelines
      const { data: pipelinesData, error: pipelinesError } = await supabase
        .from('processing_pipelines')
        .select(`
          *,
          sales_calls!inner(
            id,
            sales_person_id,
            created_at,
            profiles!inner(
              full_name,
              email
            )
          )
        `)
        .in('status', ['pending', 'processing'])
        .order('start_time', { ascending: false })
        .limit(20)

      if (pipelinesError) {
        throw pipelinesError
      }

      const formattedPipelines: ProcessingPipeline[] = pipelinesData.map(item => ({
        callId: item.call_id,
        status: item.status,
        currentStep: item.current_step,
        totalSteps: item.total_steps,
        steps: item.steps,
        startTime: item.start_time,
        endTime: item.end_time,
        error: item.error
      }))

      setPipelines(formattedPipelines)

      // Load processing stats
      const { data: statsData, error: statsError } = await supabase.functions.invoke('orchestrate-processing', {
        body: { action: 'stats' }
      })

      if (statsError) {
        throw statsError
      }

      if (statsData.success) {
        setStats(statsData.stats)
      }

    } catch (error) {
      console.error('Error loading processing data:', error)
      toast({
        title: "Error",
        description: "Failed to load processing data",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleMonitorPipelines = async () => {
    try {
      setMonitoring(true)
      
      const { data, error } = await supabase.functions.invoke('orchestrate-processing', {
        body: { action: 'monitor' }
      })

      if (error) {
        throw error
      }

      if (data.success) {
        toast({
          title: "Success",
          description: data.message
        })
        await loadData()
      }
    } catch (error) {
      console.error('Error monitoring pipelines:', error)
      toast({
        title: "Error",
        description: "Failed to monitor pipelines",
        variant: "destructive"
      })
    } finally {
      setMonitoring(false)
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

  const getProgressPercentage = (pipeline: ProcessingPipeline) => {
    if (pipeline.status === 'completed') return 100
    if (pipeline.status === 'failed') return 0
    return Math.floor((pipeline.currentStep / pipeline.totalSteps) * 100)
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

  const formatTime = (seconds: number) => {
    if (seconds < 60) {
      return `${Math.round(seconds)}s`
    } else if (seconds < 3600) {
      return `${Math.round(seconds / 60)}m`
    } else {
      return `${Math.round(seconds / 3600)}h`
    }
  }

  if (loading) {
    return (
      <div className={cn("flex items-center justify-center py-12", className)}>
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-blue-500 mx-auto mb-4 animate-spin" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Loading Processing Dashboard</h3>
          <p className="text-gray-600">Please wait while we load the processing data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Processing Dashboard</h2>
          <p className="text-gray-600">Monitor and manage call processing pipelines</p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={loadData}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={handleMonitorPipelines} disabled={monitoring}>
            <AlertTriangle className={cn("w-4 h-4 mr-2", monitoring && "animate-pulse")} />
            Monitor
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Activity className="w-8 h-8 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                  <p className="text-sm text-gray-600">Total Pipelines</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Zap className="w-8 h-8 text-yellow-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.processing}</p>
                  <p className="text-sm text-gray-600">Currently Processing</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-8 h-8 text-green-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{(stats.successRate * 100).toFixed(1)}%</p>
                  <p className="text-sm text-gray-600">Success Rate</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Clock className="w-8 h-8 text-purple-600" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{formatTime(stats.averageProcessingTime)}</p>
                  <p className="text-sm text-gray-600">Avg Processing Time</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Active Pipelines */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Activity className="w-5 h-5" />
            <span>Active Processing Pipelines</span>
          </CardTitle>
          <CardDescription>
            Currently running and pending processing pipelines
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pipelines.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Call ID</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Current Step</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Started</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pipelines.map((pipeline) => (
                    <TableRow key={pipeline.callId}>
                      <TableCell className="font-mono text-sm">
                        {pipeline.callId.slice(0, 8)}...
                      </TableCell>
                      
                      <TableCell>
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">
                            {(pipeline as any).sales_calls?.profiles?.full_name || 'Unknown'}
                          </div>
                          <div className="text-gray-500">
                            {(pipeline as any).sales_calls?.profiles?.email || ''}
                          </div>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        {getStatusBadge(pipeline.status)}
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Progress 
                            value={getProgressPercentage(pipeline)} 
                            className="w-20 h-2"
                          />
                          <span className="text-sm font-medium">
                            {getProgressPercentage(pipeline)}%
                          </span>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="text-sm">
                          <div className="font-medium">
                            Step {pipeline.currentStep} of {pipeline.totalSteps}
                          </div>
                          {pipeline.currentStep > 0 && pipeline.steps[pipeline.currentStep - 1] && (
                            <div className="text-gray-500">
                              {pipeline.steps[pipeline.currentStep - 1].name}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      
                      <TableCell className="text-sm">
                        {formatDuration(pipeline.startTime, pipeline.endTime)}
                      </TableCell>
                      
                      <TableCell className="text-sm text-gray-500">
                        {new Date(pipeline.startTime).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Activity className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Pipelines</h3>
              <p>All processing pipelines have completed or there are no calls being processed.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Processing Queue Status */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Queue Status</CardTitle>
              <CardDescription>Current processing queue status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span className="text-sm">Pending</span>
                  </div>
                  <Badge variant="outline">{stats.pending}</Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <RefreshCw className="w-4 h-4 text-blue-500" />
                    <span className="text-sm">Processing</span>
                  </div>
                  <Badge variant="default">{stats.processing}</Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm">Completed</span>
                  </div>
                  <Badge variant="outline" className="bg-green-50 text-green-700">
                    {stats.completed}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <XCircle className="w-4 h-4 text-red-500" />
                    <span className="text-sm">Failed</span>
                  </div>
                  <Badge variant="destructive">{stats.failed}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
              <CardDescription>Processing performance indicators</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Success Rate</span>
                    <span className="text-sm text-gray-600">
                      {(stats.successRate * 100).toFixed(1)}%
                    </span>
                  </div>
                  <Progress value={stats.successRate * 100} className="h-2" />
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Avg Processing Time</span>
                    <div className="font-medium">
                      {formatTime(stats.averageProcessingTime)}
                    </div>
                  </div>
                  
                  <div>
                    <span className="text-gray-500">Total Processed</span>
                    <div className="font-medium">{stats.total}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}