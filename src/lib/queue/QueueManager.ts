import { supabase } from '@/lib/supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

export type JobType = 'speech_to_text' | 'audio_analysis' | 'ai_analysis' | 'generate_recommendations' | 'full_analysis';
export type JobPriority = 'low' | 'normal' | 'high' | 'urgent';
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'retrying';

export interface QueueJob {
  id: string;
  call_id: string;
  job_type: JobType;
  priority: JobPriority;
  status: JobStatus;
  config: Record<string, any>;
  progress_percentage: number;
  current_step?: string;
  total_steps: number;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  estimated_completion?: string;
  worker_id?: string;
  worker_instance?: string;
  error_message?: string;
  error_details?: Record<string, any>;
  retry_count: number;
  max_retries: number;
  depends_on: string[];
  metadata: Record<string, any>;
}

export interface QueueWorker {
  id: string;
  worker_id: string;
  worker_instance: string;
  worker_type: string;
  status: 'idle' | 'busy' | 'offline';
  last_heartbeat: string;
  supported_job_types: JobType[];
  max_concurrent_jobs: number;
  current_job_count: number;
  metadata: Record<string, any>;
}

export interface QueueMetric {
  id: string;
  metric_name: string;
  metric_value: number;
  metric_type: 'counter' | 'gauge' | 'histogram';
  job_type?: JobType;
  priority?: JobPriority;
  status?: JobStatus;
  worker_id?: string;
  labels: Record<string, any>;
  recorded_at: string;
}

export interface JobProgressUpdate {
  job_id: string;
  progress: number;
  current_step?: string;
  estimated_completion?: Date;
  metadata?: Record<string, any>;
}

export interface QueueStats {
  total_jobs: number;
  pending_jobs: number;
  processing_jobs: number;
  completed_jobs: number;
  failed_jobs: number;
  avg_processing_time: number;
  active_workers: number;
  queue_throughput: number;
}

export class QueueManager {
  private realtimeChannel: RealtimeChannel | null = null;
  private progressCallbacks: Map<string, (update: JobProgressUpdate) => void> = new Map();
  private statusCallbacks: Map<string, (job: QueueJob) => void> = new Map();
  private metricsCallbacks: ((metrics: QueueStats) => void)[] = [];

  constructor() {
    this.setupRealtimeSubscription();
  }

  // Setup realtime subscription for queue updates
  private setupRealtimeSubscription() {
    this.realtimeChannel = supabase
      .channel('queue-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'processing_queue'
        },
        (payload) => {
          this.handleQueueUpdate(payload);
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue_workers'
        },
        (payload) => {
          this.handleWorkerUpdate(payload);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'queue_metrics'
        },
        (payload) => {
          this.handleMetricsUpdate(payload);
        }
      )
      .subscribe();
  }

  private handleQueueUpdate(payload: any) {
    const job = payload.new as QueueJob;
    
    // Trigger progress callbacks
    if (this.progressCallbacks.has(job.id)) {
      const callback = this.progressCallbacks.get(job.id)!;
      callback({
        job_id: job.id,
        progress: job.progress_percentage,
        current_step: job.current_step,
        estimated_completion: job.estimated_completion ? new Date(job.estimated_completion) : undefined,
        metadata: job.metadata
      });
    }

    // Trigger status callbacks
    if (this.statusCallbacks.has(job.id)) {
      const callback = this.statusCallbacks.get(job.id)!;
      callback(job);
    }

    // Update metrics
    this.updateMetrics();
  }

  private handleWorkerUpdate(payload: any) {
    // Update metrics when worker status changes
    this.updateMetrics();
  }

  private handleMetricsUpdate(payload: any) {
    // Trigger metrics callbacks
    this.updateMetrics();
  }

  private async updateMetrics() {
    try {
      const stats = await this.getQueueStats();
      this.metricsCallbacks.forEach(callback => callback(stats));
    } catch (error) {
      console.error('Error updating metrics:', error);
    }
  }

  // Add job to queue
  async addJob(
    callId: string,
    jobType: JobType,
    config: Record<string, any> = {},
    priority: JobPriority = 'normal',
    dependsOn: string[] = [],
    metadata: Record<string, any> = {}
  ): Promise<string> {
    const { data, error } = await supabase
      .from('processing_queue')
      .insert({
        call_id: callId,
        job_type: jobType,
        priority,
        config,
        depends_on: dependsOn,
        metadata
      })
      .select('id')
      .single();

    if (error) {
      throw new Error(`Failed to add job to queue: ${error.message}`);
    }

    // Record metric
    await this.recordMetric('jobs_added', 1, 'counter', jobType, priority);

    return data.id;
  }

  // Add multiple jobs with dependencies
  async addJobChain(
    callId: string,
    jobs: Array<{
      type: JobType;
      config?: Record<string, any>;
      priority?: JobPriority;
      metadata?: Record<string, any>;
    }>
  ): Promise<string[]> {
    const jobIds: string[] = [];
    
    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i];
      const dependsOn = i > 0 ? [jobIds[i - 1]] : [];
      
      const jobId = await this.addJob(
        callId,
        job.type,
        job.config || {},
        job.priority || 'normal',
        dependsOn,
        job.metadata || {}
      );
      
      jobIds.push(jobId);
    }

    return jobIds;
  }

  // Get job status
  async getJob(jobId: string): Promise<QueueJob | null> {
    const { data, error } = await supabase
      .from('processing_queue')
      .select('*')
      .eq('id', jobId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Job not found
      }
      throw new Error(`Failed to get job: ${error.message}`);
    }

    return data;
  }

  // Get jobs for a call
  async getCallJobs(callId: string): Promise<QueueJob[]> {
    const { data, error } = await supabase
      .from('processing_queue')
      .select('*')
      .eq('call_id', callId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Failed to get call jobs: ${error.message}`);
    }

    return data || [];
  }

  // Get queue statistics
  async getQueueStats(): Promise<QueueStats> {
    const { data: jobs, error: jobsError } = await supabase
      .from('processing_queue')
      .select('status, created_at, started_at, completed_at');

    if (jobsError) {
      throw new Error(`Failed to get queue stats: ${jobsError.message}`);
    }

    const { data: workers, error: workersError } = await supabase
      .from('queue_workers')
      .select('status')
      .neq('status', 'offline');

    if (workersError) {
      throw new Error(`Failed to get worker stats: ${workersError.message}`);
    }

    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const stats: QueueStats = {
      total_jobs: jobs.length,
      pending_jobs: jobs.filter(j => j.status === 'pending').length,
      processing_jobs: jobs.filter(j => j.status === 'processing').length,
      completed_jobs: jobs.filter(j => j.status === 'completed').length,
      failed_jobs: jobs.filter(j => j.status === 'failed').length,
      active_workers: workers.filter(w => w.status !== 'offline').length,
      avg_processing_time: 0,
      queue_throughput: 0
    };

    // Calculate average processing time
    const completedJobs = jobs.filter(j => 
      j.status === 'completed' && j.started_at && j.completed_at
    );

    if (completedJobs.length > 0) {
      const totalTime = completedJobs.reduce((sum, job) => {
        const start = new Date(job.started_at!).getTime();
        const end = new Date(job.completed_at!).getTime();
        return sum + (end - start);
      }, 0);
      
      stats.avg_processing_time = totalTime / completedJobs.length / 1000; // in seconds
    }

    // Calculate throughput (jobs completed in last hour)
    stats.queue_throughput = jobs.filter(j => 
      j.status === 'completed' && 
      j.completed_at && 
      new Date(j.completed_at) > oneHourAgo
    ).length;

    return stats;
  }

  // Cancel job
  async cancelJob(jobId: string): Promise<boolean> {
    const { error } = await supabase
      .from('processing_queue')
      .update({ 
        status: 'cancelled',
        completed_at: new Date().toISOString()
      })
      .eq('id', jobId)
      .eq('status', 'pending'); // Can only cancel pending jobs

    if (error) {
      throw new Error(`Failed to cancel job: ${error.message}`);
    }

    await this.recordMetric('jobs_cancelled', 1, 'counter');
    return true;
  }

  // Retry failed job
  async retryJob(jobId: string): Promise<boolean> {
    const { error } = await supabase
      .from('processing_queue')
      .update({ 
        status: 'pending',
        error_message: null,
        error_details: null,
        worker_id: null,
        started_at: null
      })
      .eq('id', jobId)
      .eq('status', 'failed');

    if (error) {
      throw new Error(`Failed to retry job: ${error.message}`);
    }

    await this.recordMetric('jobs_retried', 1, 'counter');
    return true;
  }

  // Get active workers
  async getActiveWorkers(): Promise<QueueWorker[]> {
    const { data, error } = await supabase
      .from('queue_workers')
      .select('*')
      .neq('status', 'offline')
      .order('last_heartbeat', { ascending: false });

    if (error) {
      throw new Error(`Failed to get workers: ${error.message}`);
    }

    return data || [];
  }

  // Record metric
  async recordMetric(
    name: string,
    value: number,
    type: 'counter' | 'gauge' | 'histogram' = 'gauge',
    jobType?: JobType,
    priority?: JobPriority,
    status?: JobStatus,
    workerId?: string,
    labels: Record<string, any> = {}
  ): Promise<void> {
    const { error } = await supabase.rpc('record_queue_metric', {
      metric_name_param: name,
      metric_value_param: value,
      metric_type_param: type,
      job_type_param: jobType,
      priority_param: priority,
      status_param: status,
      worker_id_param: workerId,
      labels_param: labels
    });

    if (error) {
      console.error('Failed to record metric:', error);
    }
  }

  // Subscribe to job progress updates
  onJobProgress(jobId: string, callback: (update: JobProgressUpdate) => void): () => void {
    this.progressCallbacks.set(jobId, callback);
    
    return () => {
      this.progressCallbacks.delete(jobId);
    };
  }

  // Subscribe to job status changes
  onJobStatusChange(jobId: string, callback: (job: QueueJob) => void): () => void {
    this.statusCallbacks.set(jobId, callback);
    
    return () => {
      this.statusCallbacks.delete(jobId);
    };
  }

  // Subscribe to queue metrics updates
  onMetricsUpdate(callback: (metrics: QueueStats) => void): () => void {
    this.metricsCallbacks.push(callback);
    
    return () => {
      const index = this.metricsCallbacks.indexOf(callback);
      if (index > -1) {
        this.metricsCallbacks.splice(index, 1);
      }
    };
  }

  // Cleanup
  destroy() {
    if (this.realtimeChannel) {
      this.realtimeChannel.unsubscribe();
      this.realtimeChannel = null;
    }
    
    this.progressCallbacks.clear();
    this.statusCallbacks.clear();
    this.metricsCallbacks.length = 0;
  }
}

// Singleton instance
export const queueManager = new QueueManager();