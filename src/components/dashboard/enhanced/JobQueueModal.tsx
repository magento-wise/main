import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  XCircle, 
  Loader2, 
  Clock, 
  RotateCcw,
  AlertTriangle,
  Play,
  Pause
} from 'lucide-react';
import { useJobQueue, JobDetails } from '@/hooks/useRealProcessingStatus';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface JobQueueModalProps {
  stage: string;
  isOpen: boolean;
  onClose: () => void;
}

const JobStatusIcon: React.FC<{ status: JobDetails['status'] }> = ({ status }) => {
  switch (status) {
    case 'processing':
    case 'generating':
    case 'enhancing':
      return <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />;
    case 'completed':
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case 'failed':
      return <XCircle className="h-4 w-4 text-red-500" />;
    case 'queued':
      return <Clock className="h-4 w-4 text-yellow-500" />;
    default:
      return <Clock className="h-4 w-4 text-gray-400" />;
  }
};

const JobStatusBadge: React.FC<{ status: JobDetails['status'] }> = ({ status }) => {
  const getVariant = () => {
    switch (status) {
      case 'processing':
      case 'generating':
      case 'enhancing':
        return 'default';
      case 'completed':
        return 'secondary';
      case 'failed':
        return 'destructive';
      case 'queued':
        return 'outline';
      default:
        return 'outline';
    }
  };

  const getLabel = () => {
    switch (status) {
      case 'processing':
        return 'Processing';
      case 'generating':
        return 'Generating';
      case 'enhancing':
        return 'Enhancing';
      case 'completed':
        return 'Completed';
      case 'failed':
        return 'Failed';
      case 'queued':
        return 'Queued';
      default:
        return status;
    }
  };

  return (
    <Badge variant={getVariant()} className="text-xs">
      {getLabel()}
    </Badge>
  );
};

export const JobQueueModal: React.FC<JobQueueModalProps> = ({ 
  stage, 
  isOpen, 
  onClose 
}) => {
  const { jobs, isLoading } = useJobQueue(stage);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [retryingJobs, setRetryingJobs] = useState<Set<string>>(new Set());

  // Update last updated time every 15 seconds
  useEffect(() => {
    if (!isOpen) return;
    
    const interval = setInterval(() => {
      setLastUpdated(new Date());
    }, 15000);
    
    return () => clearInterval(interval);
  }, [isOpen]);

  const handleRetryJob = async (jobId: string) => {
    setRetryingJobs(prev => new Set(prev).add(jobId));
    
    try {
      // Reset the job status to retry based on stage
      let updateData: any = { updated_at: new Date().toISOString() };
      
      switch (stage) {
        case 'awaiting_approval':
          updateData.workflow_stage = 'queued_for_generation';
          break;
        case 'publishing_queue':
          updateData.workflow_stage = 'queued_for_publishing';
          break;
        default:
          updateData.status = 'pending';
      }

      const { error } = await supabase
        .from('articles')
        .update(updateData)
        .eq('id', jobId);

      if (error) throw error;

      toast.success('Job retry initiated successfully');
      console.log('✅ Job retry initiated:', jobId);
      
    } catch (error: any) {
      console.error('❌ Error retrying job:', error);
      toast.error(`Failed to retry job: ${error.message}`);
    } finally {
      setRetryingJobs(prev => {
        const newSet = new Set(prev);
        newSet.delete(jobId);
        return newSet;
      });
    }
  };

  const handlePauseJob = async (jobId: string) => {
    try {
      // For now, we'll just show a message since pausing requires more complex logic
      toast.info('Job pause functionality coming soon');
      console.log('Pause requested for job:', jobId);
    } catch (error: any) {
      console.error('❌ Error pausing job:', error);
      toast.error(`Failed to pause job: ${error.message}`);
    }
  };

  const handleRefresh = () => {
    setLastUpdated(new Date());
    // The useJobQueue hook will automatically refresh
  };

  const getStageDisplayName = (stage: string) => {
    switch (stage) {
      case 'awaiting_approval':
        return 'Awaiting Final Approval';
      case 'publishing_queue':
        return 'Publishing Queue';
      case 'new_suggestions':
        return 'New Suggestions';
      default:
        return stage.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  };

  const activeJobs = jobs.filter(job => 
    ['processing', 'generating', 'enhancing'].includes(job.status)
  );
  const queuedJobs = jobs.filter(job => job.status === 'queued');
  const completedJobs = jobs.filter(job => job.status === 'completed');
  const failedJobs = jobs.filter(job => job.status === 'failed');

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 text-blue-500" />
            Job Queue - {getStageDisplayName(stage)}
          </DialogTitle>
          <DialogDescription>
            Real-time status of all background jobs for this pipeline stage
          </DialogDescription>
        </DialogHeader>

        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4 py-4 border-b">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{activeJobs.length}</div>
            <div className="text-xs text-gray-500">Active</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">{queuedJobs.length}</div>
            <div className="text-xs text-gray-500">Queued</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{completedJobs.length}</div>
            <div className="text-xs text-gray-500">Completed</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{failedJobs.length}</div>
            <div className="text-xs text-gray-500">Failed</div>
          </div>
        </div>

        {/* Job List */}
        <div className="flex-1 overflow-y-auto space-y-3">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
              <span className="ml-2 text-gray-500">Loading jobs...</span>
            </div>
          ) : jobs.length > 0 ? (
            jobs.map(job => (
              <div 
                key={job.id} 
                className="flex items-center gap-3 p-4 border rounded-lg hover:bg-gray-50 transition-colors"
              >
                <JobStatusIcon status={job.status} />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="font-medium truncate">{job.title}</div>
                    <JobStatusBadge status={job.status} />
                  </div>
                  
                  <div className="text-sm text-gray-500 mb-1">{job.operation}</div>
                  
                  {/* Progress bar for active jobs */}
                  {['processing', 'generating', 'enhancing'].includes(job.status) && (
                    <div className="mt-2">
                      <Progress value={job.progress} className="h-1.5" />
                      <div className="flex justify-between text-xs text-gray-500 mt-1">
                        <span>{job.progress}% complete</span>
                        <span>{job.estimatedTimeRemaining} remaining</span>
                      </div>
                    </div>
                  )}
                  
                  {/* Error message for failed jobs */}
                  {job.status === 'failed' && job.errorMessage && (
                    <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                      <AlertTriangle className="h-3 w-3 inline mr-1" />
                      {job.errorMessage}
                    </div>
                  )}
                </div>
                
                <div className="text-right">
                  <div className="text-xs text-gray-500 mb-2">
                    {formatDistanceToNow(new Date(job.createdAt))} ago
                  </div>
                  
                  {/* Action buttons */}
                  <div className="flex gap-1">
                    {job.status === 'failed' && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleRetryJob(job.id)}
                        disabled={retryingJobs.has(job.id)}
                        className="h-7 px-2 text-xs"
                      >
                        {retryingJobs.has(job.id) ? (
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3 w-3 mr-1" />
                        )}
                        {retryingJobs.has(job.id) ? 'Retrying...' : 'Retry'}
                      </Button>
                    )}
                    
                    {['processing', 'generating', 'enhancing'].includes(job.status) && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handlePauseJob(job.id)}
                        className="h-7 px-2 text-xs"
                      >
                        <Pause className="h-3 w-3 mr-1" />
                        Pause
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 text-gray-500">
              <CheckCircle className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p className="text-lg font-medium mb-1">No active jobs in queue</p>
              <p className="text-sm">All jobs for this stage have been completed or are waiting to be scheduled.</p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-xs text-gray-500">
            Last updated: {lastUpdated.toLocaleTimeString()} • Auto-refresh every 15s
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RotateCcw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};