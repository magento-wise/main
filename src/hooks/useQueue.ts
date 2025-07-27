import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  queueManager, 
  QueueJob, 
  QueueStats, 
  JobType, 
  JobPriority, 
  JobProgressUpdate 
} from '@/lib/queue/QueueManager';

// Hook for managing individual job
export const useJob = (jobId: string | null) => {
  const [job, setJob] = useState<QueueJob | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) {
      setJob(null);
      return;
    }

    setLoading(true);
    setError(null);

    // Load initial job data
    queueManager.getJob(jobId)
      .then(jobData => {
        setJob(jobData);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });

    // Subscribe to job updates
    const unsubscribe = queueManager.onJobStatusChange(jobId, (updatedJob) => {
      setJob(updatedJob);
    });

    return unsubscribe;
  }, [jobId]);

  const cancelJob = useCallback(async () => {
    if (!jobId) return false;
    
    try {
      const result = await queueManager.cancelJob(jobId);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel job');
      return false;
    }
  }, [jobId]);

  const retryJob = useCallback(async () => {
    if (!jobId) return false;
    
    try {
      const result = await queueManager.retryJob(jobId);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retry job');
      return false;
    }
  }, [jobId]);

  return {
    job,
    loading,
    error,
    cancelJob,
    retryJob
  };
};

// Hook for job progress tracking
export const useJobProgress = (jobId: string | null) => {
  const [progress, setProgress] = useState<JobProgressUpdate | null>(null);

  useEffect(() => {
    if (!jobId) {
      setProgress(null);
      return;
    }

    const unsubscribe = queueManager.onJobProgress(jobId, (update) => {
      setProgress(update);
    });

    return unsubscribe;
  }, [jobId]);

  return progress;
};

// Hook for call jobs management
export const useCallJobs = (callId: string | null) => {
  const [jobs, setJobs] = useState<QueueJob[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    if (!callId) {
      setJobs([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const jobsData = await queueManager.getCallJobs(callId);
      setJobs(jobsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, [callId]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const addJob = useCallback(async (
    jobType: JobType,
    config: Record<string, any> = {},
    priority: JobPriority = 'normal',
    dependsOn: string[] = [],
    metadata: Record<string, any> = {}
  ) => {
    if (!callId) return null;

    try {
      const jobId = await queueManager.addJob(
        callId,
        jobType,
        config,
        priority,
        dependsOn,
        metadata
      );
      
      // Reload jobs to get updated list
      await loadJobs();
      
      return jobId;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add job');
      return null;
    }
  }, [callId, loadJobs]);

  const addJobChain = useCallback(async (
    jobsConfig: Array<{
      type: JobType;
      config?: Record<string, any>;
      priority?: JobPriority;
      metadata?: Record<string, any>;
    }>
  ) => {
    if (!callId) return [];

    try {
      const jobIds = await queueManager.addJobChain(callId, jobsConfig);
      
      // Reload jobs to get updated list
      await loadJobs();
      
      return jobIds;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add job chain');
      return [];
    }
  }, [callId, loadJobs]);

  // Get job statistics for this call
  const getCallStats = useCallback(() => {
    const stats = {
      total: jobs.length,
      pending: jobs.filter(j => j.status === 'pending').length,
      processing: jobs.filter(j => j.status === 'processing').length,
      completed: jobs.filter(j => j.status === 'completed').length,
      failed: jobs.filter(j => j.status === 'failed').length,
      cancelled: jobs.filter(j => j.status === 'cancelled').length,
      retrying: jobs.filter(j => j.status === 'retrying').length,
    };

    const overallProgress = jobs.length > 0 
      ? jobs.reduce((sum, job) => sum + job.progress_percentage, 0) / jobs.length
      : 0;

    return { ...stats, overallProgress };
  }, [jobs]);

  return {
    jobs,
    loading,
    error,
    addJob,
    addJobChain,
    refreshJobs: loadJobs,
    callStats: getCallStats()
  };
};

// Hook for queue statistics and monitoring
export const useQueueStats = (refreshInterval: number = 5000) => {
  const [stats, setStats] = useState<QueueStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout>();

  const loadStats = useCallback(async () => {
    try {
      const statsData = await queueManager.getQueueStats();
      setStats(statsData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Load initial stats
    loadStats();

    // Subscribe to real-time updates
    const unsubscribe = queueManager.onMetricsUpdate((newStats) => {
      setStats(newStats);
    });

    // Set up periodic refresh as fallback
    intervalRef.current = setInterval(loadStats, refreshInterval);

    return () => {
      unsubscribe();
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [loadStats, refreshInterval]);

  return {
    stats,
    loading,
    error,
    refresh: loadStats
  };
};

// Hook for queue management operations
export const useQueueManager = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addJob = useCallback(async (
    callId: string,
    jobType: JobType,
    config: Record<string, any> = {},
    priority: JobPriority = 'normal',
    dependsOn: string[] = [],
    metadata: Record<string, any> = {}
  ) => {
    setLoading(true);
    setError(null);

    try {
      const jobId = await queueManager.addJob(
        callId,
        jobType,
        config,
        priority,
        dependsOn,
        metadata
      );
      return jobId;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add job');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const addFullAnalysisJob = useCallback(async (
    callId: string,
    priority: JobPriority = 'normal'
  ) => {
    setLoading(true);
    setError(null);

    try {
      // Create a chain of jobs for full analysis
      const jobIds = await queueManager.addJobChain(callId, [
        {
          type: 'speech_to_text',
          priority,
          metadata: { step: 1, description: 'Converting speech to text' }
        },
        {
          type: 'audio_analysis',
          priority,
          metadata: { step: 2, description: 'Analyzing audio characteristics' }
        },
        {
          type: 'ai_analysis',
          priority,
          metadata: { step: 3, description: 'AI analysis of conversation' }
        },
        {
          type: 'generate_recommendations',
          priority,
          metadata: { step: 4, description: 'Generating recommendations' }
        }
      ]);

      return jobIds;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start full analysis');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const recordMetric = useCallback(async (
    name: string,
    value: number,
    type: 'counter' | 'gauge' | 'histogram' = 'gauge',
    labels: Record<string, any> = {}
  ) => {
    try {
      await queueManager.recordMetric(name, value, type, undefined, undefined, undefined, undefined, labels);
    } catch (err) {
      console.error('Failed to record metric:', err);
    }
  }, []);

  return {
    loading,
    error,
    addJob,
    addFullAnalysisJob,
    recordMetric,
    queueManager
  };
};

// Hook for monitoring job progress with notifications
export const useJobMonitor = (jobId: string | null, options?: {
  onComplete?: (job: QueueJob) => void;
  onFailed?: (job: QueueJob) => void;
  onProgress?: (progress: JobProgressUpdate) => void;
}) => {
  const { job } = useJob(jobId);
  const progress = useJobProgress(jobId);

  useEffect(() => {
    if (!job) return;

    if (job.status === 'completed' && options?.onComplete) {
      options.onComplete(job);
    } else if (job.status === 'failed' && options?.onFailed) {
      options.onFailed(job);
    }
  }, [job, options]);

  useEffect(() => {
    if (progress && options?.onProgress) {
      options.onProgress(progress);
    }
  }, [progress, options]);

  return {
    job,
    progress,
    isCompleted: job?.status === 'completed',
    isFailed: job?.status === 'failed',
    isProcessing: job?.status === 'processing',
    isPending: job?.status === 'pending'
  };
};