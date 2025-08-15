import { supabase } from '@/integrations/supabase/client';
import { 
  CronJob, 
  CronRun, 
  JobCreationRequest, 
  JobUpdateRequest, 
  JobExecutionRequest,
  CronServiceResponse,
  JobExecutionResponse,
  CronValidationResult,
  DashboardStats
} from '../types/cronTypes';

export class CronService {
  private static instance: CronService;
  private lastCheckTime: Date = new Date();
  
  static getInstance(): CronService {
    if (!CronService.instance) {
      CronService.instance = new CronService();
    }
    return CronService.instance;
  }
  
  // Get all cron jobs with real-time data
  async getAllJobs(): Promise<CronServiceResponse<CronJob[]>> {
    try {
      console.log('🔄 CronService: Fetching all cron jobs...');
      
      // Get jobs from pg_cron with enhanced error handling
      const { data: jobs, error: jobsError } = await supabase.rpc('get_active_cron_jobs');
      
      if (jobsError) {
        console.error('❌ CronService: Error fetching jobs:', jobsError);
        
        // If it's a permission error, provide a helpful message
        if (jobsError.message.includes('permission') || jobsError.message.includes('schema')) {
          return { 
            data: null, 
            error: 'Cron schema access denied. Please run the cron access fix script in your Supabase SQL editor.', 
            success: false 
          };
        }
        
        return { data: null, error: jobsError.message, success: false };
      }

      // Get execution history for each job
      const enhancedJobs = await Promise.all(
        (jobs || []).map(async (job: any) => {
          // Map database fields to interface fields
          const mappedJob = {
            jobid: job.jobid,
            schedule: job.schedule,
            command: job.command,
            nodename: null, // Not provided by get_active_cron_jobs
            nodeport: null, // Not provided by get_active_cron_jobs
            database: null, // Not provided by get_active_cron_jobs
            username: null, // Not provided by get_active_cron_jobs
            active: job.active,
            jobname: job.jobname // Additional field from database
          };
          const enhancedJob = await this.enhanceJobWithHistory(mappedJob);
          return enhancedJob;
        })
      );

      this.lastCheckTime = new Date();
      console.log(`✅ CronService: Fetched ${enhancedJobs.length} jobs at ${this.lastCheckTime.toISOString()}`);
      
      return { data: enhancedJobs, error: null, success: true };
    } catch (error) {
      console.error('❌ CronService: Exception in getAllJobs:', error);
      return { 
        data: null, 
        error: error instanceof Error ? error.message : 'Unknown error', 
        success: false 
      };
    }
  }
  
  // Get execution history for a specific job
  async getJobHistory(jobId: number): Promise<CronServiceResponse<CronRun[]>> {
    try {
      console.log(`🔄 CronService: Fetching history for job ${jobId}...`);
      
      const { data: runs, error } = await supabase.rpc('get_cron_history', { job_id: jobId });
      
      if (error) {
        console.error(`❌ CronService: Error fetching history for job ${jobId}:`, error);
        return { data: null, error: error.message, success: false };
      }

      const enhancedRuns = (runs || []).map((run: any) => this.enhanceRunData(run));
      
      console.log(`✅ CronService: Fetched ${enhancedRuns.length} runs for job ${jobId}`);
      return { data: enhancedRuns, error: null, success: true };
    } catch (error) {
      console.error(`❌ CronService: Exception in getJobHistory for job ${jobId}:`, error);
      return { 
        data: null, 
        error: error instanceof Error ? error.message : 'Unknown error', 
        success: false 
      };
    }
  }
  
  // Create a new cron job
  async createJob(request: JobCreationRequest): Promise<CronServiceResponse<CronJob>> {
    try {
      console.log('🔄 CronService: Creating new cron job...', request);
      
      // Validate cron expression first
      const validation = this.validateCronExpression(request.schedule);
      if (!validation.isValid) {
        return { data: null, error: validation.error || 'Invalid cron expression', success: false };
      }

      const { data, error } = await supabase.rpc('create_cron_job', {
        schedule: request.schedule,
        command: request.command,
        database: request.database || null,
        username: request.username || null
      });

      if (error) {
        console.error('❌ CronService: Error creating job:', error);
        return { data: null, error: error.message, success: false };
      }

      console.log('✅ CronService: Job created successfully:', data);
      return { data: data, error: null, success: true };
    } catch (error) {
      console.error('❌ CronService: Exception in createJob:', error);
      return { 
        data: null, 
        error: error instanceof Error ? error.message : 'Unknown error', 
        success: false 
      };
    }
  }
  
  // Toggle job active status
  async toggleJob(jobId: number, active: boolean): Promise<CronServiceResponse<boolean>> {
    try {
      console.log(`🔄 CronService: Toggling job ${jobId} to ${active ? 'active' : 'inactive'}...`);
      
      const { data, error } = await supabase.rpc('toggle_cron_job', {
        job_id: jobId,
        active: active
      });

      if (error) {
        console.error(`❌ CronService: Error toggling job ${jobId}:`, error);
        return { data: null, error: error.message, success: false };
      }

      console.log(`✅ CronService: Job ${jobId} toggled successfully`);
      return { data: true, error: null, success: true };
    } catch (error) {
      console.error(`❌ CronService: Exception in toggleJob for job ${jobId}:`, error);
      return { 
        data: null, 
        error: error instanceof Error ? error.message : 'Unknown error', 
        success: false 
      };
    }
  }
  
  // Delete a cron job
  async deleteJob(jobId: number): Promise<CronServiceResponse<boolean>> {
    try {
      console.log(`🔄 CronService: Deleting job ${jobId}...`);
      
      const { data, error } = await supabase.rpc('delete_cron_job', { job_id: jobId });

      if (error) {
        console.error(`❌ CronService: Error deleting job ${jobId}:`, error);
        return { data: null, error: error.message, success: false };
      }

      console.log(`✅ CronService: Job ${jobId} deleted successfully`);
      return { data: true, error: null, success: true };
    } catch (error) {
      console.error(`❌ CronService: Exception in deleteJob for job ${jobId}:`, error);
      return { 
        data: null, 
        error: error instanceof Error ? error.message : 'Unknown error', 
        success: false 
      };
    }
  }
  
  // Duplicate a cron job
  async duplicateJob(jobId: number): Promise<CronServiceResponse<CronJob>> {
    try {
      console.log(`🔄 CronService: Duplicating job ${jobId}...`);
      
      // First get the original job
      const { data: jobs, error: jobsError } = await supabase.rpc('get_active_cron_jobs');
      
      if (jobsError) {
        console.error('❌ CronService: Error fetching jobs for duplication:', jobsError);
        return { data: null, error: jobsError.message, success: false };
      }

      const originalJob = (jobs || []).find((job: any) => job.jobid === jobId);
      if (!originalJob) {
        return { data: null, error: 'Job not found', success: false };
      }

      // Map database fields to interface fields
      const mappedJob = {
        jobid: originalJob.jobid,
        schedule: originalJob.schedule,
        command: originalJob.command,
        nodename: null,
        nodeport: null,
        database: null,
        username: null,
        active: originalJob.active,
        jobname: originalJob.jobname
      };

      // Create new job with "_copy" suffix in command
      const newCommand = originalJob.command.includes('_copy') 
        ? `${originalJob.command}_copy` 
        : `${originalJob.command}_copy`;

      const { data, error } = await supabase.rpc('create_cron_job', {
        schedule: originalJob.schedule,
        command: newCommand,
        database: originalJob.database,
        username: originalJob.username
      });

      if (error) {
        console.error('❌ CronService: Error duplicating job:', error);
        return { data: null, error: error.message, success: false };
      }

      console.log('✅ CronService: Job duplicated successfully:', data);
      return { data: data, error: null, success: true };
    } catch (error) {
      console.error('❌ CronService: Exception in duplicateJob:', error);
      return { 
        data: null, 
        error: error instanceof Error ? error.message : 'Unknown error', 
        success: false 
      };
    }
  }
  
  // Manual job execution
  async runJobNow(jobId: number): Promise<CronServiceResponse<JobExecutionResponse>> {
    try {
      console.log(`🔄 CronService: Manually executing job ${jobId}...`);
      
      // Get the job details first
      const { data: jobs, error: jobsError } = await supabase.rpc('get_active_cron_jobs');
      
      if (jobsError) {
        console.error('❌ CronService: Error fetching job for execution:', jobsError);
        return { data: null, error: `Failed to fetch job details: ${jobsError.message}`, success: false };
      }

      const job = (jobs || []).find((j: any) => j.jobid === jobId);
      if (!job) {
        return { data: null, error: `Job with ID ${jobId} not found`, success: false };
      }

      console.log(`📋 CronService: Found job ${jobId}:`, { command: job.command, active: job.active });

      // Check if job is active
      if (!job.active) {
        return { 
          data: null, 
          error: `Cannot execute inactive job ${jobId}. Please enable the job first.`, 
          success: false 
        };
      }

      // Execute the job using the secure RPC function
      console.log(`🚀 CronService: Calling cron_run_job RPC with job_id: ${jobId}`);
      const { data, error } = await supabase.rpc('cron_run_job', { p_jobid: jobId });
      
      console.log(`📊 CronService: RPC response:`, { data, error });

      if (error) {
        console.error(`❌ CronService: Error executing job ${jobId}:`, error);
        return { 
          data: null, 
          error: `Job execution failed: ${error.message}`, 
          success: false 
        };
      }

      console.log(`✅ CronService: Job ${jobId} executed successfully:`, data);
      
      // Parse the response from cron_run_job function
      if (data && typeof data === 'object') {
        const success = data.success === true;
        return { 
          data: { 
            success, 
            message: data.message || (success ? 'Job executed successfully' : 'Job execution failed'), 
            runId: data.runid || null,
            jobId: data.job_id || jobId,
            jobName: data.job_name || job.jobname,
            startTime: data.start_time || null,
            endTime: data.end_time || null,
            duration: data.duration || null,
            error: data.error || null
          }, 
          error: success ? null : (data.error || data.message || 'Unknown execution error'), 
          success 
        };
      }

      // Fallback for unexpected response format
      console.warn(`⚠️ CronService: Unexpected response format for job ${jobId}:`, data);
      return { 
        data: { success: true, message: 'Job executed successfully', runId: null }, 
        error: null, 
        success: true 
      };
    } catch (error) {
      console.error(`❌ CronService: Exception in runJobNow for job ${jobId}:`, error);
      return { 
        data: null, 
        error: `Job execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`, 
        success: false 
      };
    }
  }
  
  // Get dashboard statistics
  async getDashboardStats(): Promise<CronServiceResponse<DashboardStats>> {
    try {
      console.log('🔄 CronService: Fetching dashboard statistics...');
      
      const { data: jobs, error: jobsError } = await supabase.rpc('get_active_cron_jobs');
      
      if (jobsError) {
        console.error('❌ CronService: Error fetching jobs for stats:', jobsError);
        return { data: null, error: jobsError.message, success: false };
      }

      const jobList = jobs || [];
      const stats: DashboardStats = {
        totalJobs: jobList.length,
        activeJobs: jobList.filter((job: any) => job.active).length,
        disabledJobs: jobList.filter((job: any) => !job.active).length,
        failedJobs: 0, // Will be calculated from history
        runningJobs: 0, // Will be calculated from recent runs
        lastUpdateTime: this.lastCheckTime
      };

      // Calculate failed and running jobs from recent history
      const recentRuns = await this.getRecentRuns();
      if (recentRuns.success && recentRuns.data) {
        stats.failedJobs = recentRuns.data.filter(run => !run.success).length;
        stats.runningJobs = recentRuns.data.filter(run => run.status === 'running').length;
      }

      console.log('✅ CronService: Dashboard stats calculated:', stats);
      return { data: stats, error: null, success: true };
    } catch (error) {
      console.error('❌ CronService: Exception in getDashboardStats:', error);
      return { 
        data: null, 
        error: error instanceof Error ? error.message : 'Unknown error', 
        success: false 
      };
    }
  }
  
  // Get last check time
  getLastCheckTime(): Date {
    return this.lastCheckTime;
  }
  
  // Validate cron expression
  validateCronExpression(expression: string): CronValidationResult {
    try {
      // Basic cron validation (minute hour day month weekday)
      const parts = expression.trim().split(/\s+/);
      
      if (parts.length !== 5) {
        return { isValid: false, error: 'Cron expression must have exactly 5 parts' };
      }

      const [minute, hour, day, month, weekday] = parts;
      
      // Validate each part
      const validators = [
        { field: 'minute', value: minute, range: [0, 59] },
        { field: 'hour', value: hour, range: [0, 23] },
        { field: 'day', value: day, range: [1, 31] },
        { field: 'month', value: month, range: [1, 12] },
        { field: 'weekday', value: weekday, range: [0, 6] }
      ];

      for (const validator of validators) {
        if (!this.isValidCronPart(validator.value, validator.range)) {
          return { 
            isValid: false, 
            error: `Invalid ${validator.field}: ${validator.value}` 
          };
        }
      }

      return { 
        isValid: true, 
        description: this.generateCronDescription(expression)
      };
    } catch (error) {
      return { 
        isValid: false, 
        error: error instanceof Error ? error.message : 'Invalid cron expression' 
      };
    }
  }
  
  // Private helper methods
  private async enhanceJobWithHistory(job: any): Promise<CronJob> {
    try {
      // Get recent runs for this job
      const { data: runs } = await supabase.rpc('get_cron_history', { job_id: job.jobid });
      const jobRuns = runs || [];

      // Calculate statistics
      const totalRuns = jobRuns.length;
      const failedRuns = jobRuns.filter((run: any) => run.status !== 'succeeded').length;
      const successRate = totalRuns > 0 ? ((totalRuns - failedRuns) / totalRuns) * 100 : 0;
      
      // Calculate average duration - handle missing fields gracefully
      const completedRuns = jobRuns.filter((run: any) => {
        try {
          return run.start_time && run.end_time && 
                 new Date(run.start_time).getTime() && 
                 new Date(run.end_time).getTime();
        } catch {
          return false;
        }
      });
      
      const averageDuration = completedRuns.length > 0 
        ? completedRuns.reduce((sum: number, run: any) => {
            try {
              const start = new Date(run.start_time);
              const end = new Date(run.end_time);
              return sum + (end.getTime() - start.getTime());
            } catch {
              return sum;
            }
          }, 0) / completedRuns.length
        : 0;

      // Get last run - handle cases where jobs have never been executed
      let lastRun: Date | undefined;
      if (jobRuns.length > 0 && jobRuns[0].start_time) {
        try {
          lastRun = new Date(jobRuns[0].start_time);
          // Validate the date
          if (isNaN(lastRun.getTime())) {
            lastRun = undefined;
          }
        } catch (error) {
          console.warn(`Invalid start_time for job ${job.jobid}:`, jobRuns[0].start_time);
          lastRun = undefined;
        }
      }
      
      const isRunning = jobRuns.some((run: any) => run.status === 'running');

      return {
        ...job,
        lastRun,
        successRate: Math.round(successRate * 100) / 100,
        averageDuration: Math.round(averageDuration),
        isRunning,
        totalRuns,
        failedRuns,
        lastError: jobRuns.find((run: any) => run.status !== 'succeeded')?.return_message || undefined
      };
    } catch (error) {
      console.error(`Error enhancing job ${job.jobid}:`, error);
      // Return a safe fallback
      return {
        ...job,
        lastRun: undefined,
        successRate: 0,
        averageDuration: 0,
        isRunning: false,
        totalRuns: 0,
        failedRuns: 0,
        lastError: undefined
      };
    }
  }
  
  private enhanceRunData(run: any): CronRun {
    // Safely create Date objects with validation
    const createValidDate = (dateString: any): Date | null => {
      if (!dateString) return null;
      try {
        const date = new Date(dateString);
        return isNaN(date.getTime()) ? null : date;
      } catch {
        return null;
      }
    };

    const startTime = createValidDate(run.start_time);
    const endTime = createValidDate(run.end_time);
    const duration = startTime && endTime ? endTime.getTime() - startTime.getTime() : undefined;
    const success = run.status === 'succeeded';

    return {
      ...run,
      duration,
      success,
      triggerType: run.manual_trigger ? 'manual' : 'scheduled',
      errorCode: !success ? run.return_message : undefined
    };
  }
  
  private async getRecentRuns(): Promise<CronServiceResponse<CronRun[]>> {
    try {
      // Get recent runs from all jobs
      const { data: jobs } = await supabase.rpc('get_active_cron_jobs');
      const allRuns: CronRun[] = [];

      for (const job of jobs || []) {
        const { data: runs } = await supabase.rpc('get_cron_history', { job_id: job.jobid });
        if (runs) {
          allRuns.push(...runs.map((run: any) => this.enhanceRunData(run)));
        }
      }

      // Sort by start time and get recent ones - with proper date validation
      const recentRuns = allRuns
        .filter(run => {
          if (!run.started_at) return false;
          try {
            const date = new Date(run.started_at);
            return !isNaN(date.getTime());
          } catch {
            return false;
          }
        })
        .sort((a, b) => {
          try {
            const dateA = new Date(a.started_at!);
            const dateB = new Date(b.started_at!);
            return dateB.getTime() - dateA.getTime();
          } catch {
            return 0;
          }
        })
        .slice(0, 50); // Last 50 runs

      return { data: recentRuns, error: null, success: true };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error.message : 'Unknown error', success: false };
    }
  }
  
  private isValidCronPart(part: string, range: [number, number]): boolean {
    if (part === '*' || part === '?') return true;
    
    // Check for specific numbers
    if (/^\d+$/.test(part)) {
      const num = parseInt(part);
      return num >= range[0] && num <= range[1];
    }
    
    // Check for ranges (e.g., 1-5)
    if (/^\d+-\d+$/.test(part)) {
      const [start, end] = part.split('-').map(Number);
      return start >= range[0] && end <= range[1] && start <= end;
    }
    
    // Check for lists (e.g., 1,3,5)
    if (/^\d+(,\d+)*$/.test(part)) {
      return part.split(',').every(num => {
        const n = parseInt(num);
        return n >= range[0] && n <= range[1];
      });
    }
    
    // Check for step values (e.g., */5)
    if (/^\*\/\d+$/.test(part)) {
      const step = parseInt(part.split('/')[1]);
      return step > 0 && step <= range[1];
    }
    
    return false;
  }
  
  private generateCronDescription(expression: string): string {
    const parts = expression.trim().split(/\s+/);
    const [minute, hour, day, month, weekday] = parts;
    
    let description = '';
    
    if (minute === '*' && hour === '*' && day === '*' && month === '*' && weekday === '*') {
      description = 'Every minute';
    } else if (minute !== '*' && hour === '*' && day === '*' && month === '*' && weekday === '*') {
      description = `Every ${minute} minutes`;
    } else if (minute === '0' && hour !== '*' && day === '*' && month === '*' && weekday === '*') {
      description = `Every day at ${hour}:00`;
    } else if (minute === '0' && hour === '0' && day === '*' && month === '*' && weekday === '*') {
      description = 'Every day at midnight';
    } else {
      description = `Custom schedule: ${expression}`;
    }
    
    return description;
  }
}

export default CronService;
