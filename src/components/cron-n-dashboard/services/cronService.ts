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
      
      // Try to get jobs with last run data first using the updated function
      const { data: jobsWithLastRun, error: lastRunError } = await supabase.rpc('get_all_cron_jobs_with_last_run' as any);
      
      if (lastRunError) {
        console.error('❌ CronService: Error with get_all_cron_jobs_with_last_run:', lastRunError);
        
        // If it's a permission error, provide a helpful message
        if (lastRunError.message.includes('permission') || lastRunError.message.includes('schema')) {
          return { 
            data: null, 
            error: 'Cron schema access denied. Please run the cron access fix script in your Supabase SQL editor.', 
            success: false 
          };
        }
        
        // If the function doesn't exist, try the fallback
        if (lastRunError.message.includes('function') && lastRunError.message.includes('does not exist')) {
          console.log('⚠️ CronService: get_all_cron_jobs_with_last_run function not found, using fallback');
        } else {
          return { data: null, error: lastRunError.message, success: false };
        }
      }
      
      if (!lastRunError && jobsWithLastRun && Array.isArray(jobsWithLastRun)) {
        console.log('✅ CronService: Got jobs with last run data');
        const enhancedJobs = jobsWithLastRun.map((job: any) => ({
          jobid: job.jobid,
          schedule: job.schedule,
          command: job.command,
          nodename: null, // Not provided by the function
          nodeport: null, // Not provided by the function
          database: null, // Not provided by the function
          username: null, // Not provided by the function
          active: job.active,
          jobname: `Job ${job.jobid}`, // Fallback name
          lastRun: job.last_run ? new Date(job.last_run) : undefined,
          successRate: job.last_run_status === 'succeeded' ? 100 : 
                      job.last_run_status === 'failed' ? 0 : 
                      job.last_run_status === 'never' ? 0 : 50,
          averageDuration: job.duration_seconds || 0,
          isRunning: false,
          totalRuns: job.last_run ? 1 : 0,
          failedRuns: job.last_run_status === 'failed' ? 1 : 0,
          lastError: job.last_run_status === 'failed' ? 'Last run failed' : 
                    job.last_run_status === 'never' ? 'No runs yet' : undefined
        }));
        
        this.lastCheckTime = new Date();
        console.log(`✅ CronService: Fetched ${enhancedJobs.length} jobs with last run data`);
        return { data: enhancedJobs, error: null, success: true };
      }
      
      // Fallback to original method if last run data is not available
      console.log('⚠️ CronService: Last run data not available, using fallback method');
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
      
      // For now, return empty array since get_cron_history RPC doesn't exist
      console.log(`⚠️ CronService: get_cron_history RPC not available, returning empty history for job ${jobId}`);
      return { data: [], error: null, success: true };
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

      // For now, return error since create_cron_job RPC doesn't exist
      console.log('⚠️ CronService: create_cron_job RPC not available');
      return { data: null, error: 'Job creation not available in this version', success: false };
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
      
      // For now, return error since toggle_cron_job RPC doesn't exist
      console.log('⚠️ CronService: toggle_cron_job RPC not available');
      return { data: null, error: 'Job toggle not available in this version', success: false };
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
      
      // For now, return error since delete_cron_job RPC doesn't exist
      console.log('⚠️ CronService: delete_cron_job RPC not available');
      return { data: null, error: 'Job deletion not available in this version', success: false };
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
      
      // For now, return error since create_cron_job RPC doesn't exist
      console.log('⚠️ CronService: create_cron_job RPC not available for duplication');
      return { data: null, error: 'Job duplication not available in this version', success: false };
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
      const { data, error } = await (supabase.rpc as any)('cron_run_job', { job_id: jobId });
      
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
        const responseData = data as any;
        const success = responseData.success === true;
        return { 
          data: { 
            success, 
            message: responseData.message || (success ? 'Job executed successfully' : 'Job execution failed'), 
            runId: responseData.runid || undefined,
            error: responseData.error || undefined
          }, 
          error: success ? null : (responseData.error || responseData.message || 'Unknown execution error'), 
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
        { field: 'minute', value: minute, range: [0, 59] as [number, number] },
        { field: 'hour', value: hour, range: [0, 23] as [number, number] },
        { field: 'day', value: day, range: [1, 31] as [number, number] },
        { field: 'month', value: month, range: [1, 12] as [number, number] },
        { field: 'weekday', value: weekday, range: [0, 6] as [number, number] }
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
      // For now, return basic job info since get_cron_history RPC doesn't exist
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
      // For now, return empty array since get_cron_history RPC doesn't exist
      return { data: [], error: null, success: true };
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
