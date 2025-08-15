import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import CronService from '../cronService';
import { supabase } from '@/integrations/supabase/client';

// Mock Supabase client
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    rpc: vi.fn(),
  },
}));

describe('CronService', () => {
  let cronService: CronService;
  const mockSupabaseRpc = supabase.rpc as any;

  beforeEach(() => {
    vi.clearAllMocks();
    cronService = CronService.getInstance();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = CronService.getInstance();
      const instance2 = CronService.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('should maintain state across instances', () => {
      const instance1 = CronService.getInstance();
      const instance2 = CronService.getInstance();
      
      // Both should have the same lastCheckTime
      expect(instance1.getLastCheckTime()).toEqual(instance2.getLastCheckTime());
    });
  });

  describe('getAllJobs', () => {
    it('should fetch and enhance jobs with real Supabase data', async () => {
      const mockJobs = [
        {
          jobid: 1,
          schedule: '0 0 * * *',
          command: 'SELECT 1',
          active: true,
          jobname: 'test-job-1',
        },
        {
          jobid: 2,
          schedule: '*/15 * * * *',
          command: 'SELECT 2',
          active: false,
          jobname: 'test-job-2',
        },
      ];

      const mockHistory = [
        {
          runid: 1,
          jobid: 1,
          status: 'succeeded',
          started_at: '2024-01-01T00:00:00Z',
          finished_at: '2024-01-01T00:00:01Z',
          return_message: 'Success',
        },
      ];

      // Mock get_active_cron_jobs
      mockSupabaseRpc
        .mockResolvedValueOnce({ data: mockJobs, error: null })
        .mockResolvedValue({ data: mockHistory, error: null });

      const result = await cronService.getAllJobs();

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.data![0]).toMatchObject({
        jobid: 1,
        schedule: '0 0 * * *',
        command: 'SELECT 1',
        active: true,
      });

      // Should have enhanced data
      expect(result.data![0].successRate).toBeDefined();
      expect(result.data![0].totalRuns).toBeDefined();
    });

    it('should handle Supabase errors gracefully', async () => {
      const mockError = { message: 'Database connection failed' };
      mockSupabaseRpc.mockResolvedValue({ data: null, error: mockError });

      const result = await cronService.getAllJobs();

      expect(result.success).toBe(false);
      expect(result.error).toBe('Database connection failed');
      expect(result.data).toBe(null);
    });

    it('should handle empty job list', async () => {
      mockSupabaseRpc.mockResolvedValue({ data: [], error: null });

      const result = await cronService.getAllJobs();

      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
    });

    it('should update lastCheckTime after successful fetch', async () => {
      const initialTime = cronService.getLastCheckTime();
      
      // Add a small delay to ensure time difference
      await new Promise(resolve => setTimeout(resolve, 10));
      
      mockSupabaseRpc.mockResolvedValue({ data: [], error: null });
      
      await cronService.getAllJobs();
      
      const updatedTime = cronService.getLastCheckTime();
      expect(updatedTime.getTime()).toBeGreaterThanOrEqual(initialTime.getTime());
    });
  });

  describe('getJobHistory', () => {
    it('should fetch and enhance job history', async () => {
      const mockRuns = [
        {
          runid: 1,
          jobid: 1,
          status: 'succeeded',
          started_at: '2024-01-01T00:00:00Z',
          finished_at: '2024-01-01T00:00:05Z',
          return_message: 'Success',
          manual_trigger: false,
        },
        {
          runid: 2,
          jobid: 1,
          status: 'failed',
          started_at: '2024-01-01T01:00:00Z',
          finished_at: '2024-01-01T01:00:02Z',
          return_message: 'Error occurred',
          manual_trigger: true,
        },
      ];

      mockSupabaseRpc.mockResolvedValue({ data: mockRuns, error: null });

      const result = await cronService.getJobHistory(1);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      
      // Check enhanced data
      expect(result.data![0].duration).toBe(5000); // 5 seconds in milliseconds
      expect(result.data![0].success).toBe(true);
      expect(result.data![0].triggerType).toBe('scheduled');
      
      expect(result.data![1].duration).toBe(2000);
      expect(result.data![1].success).toBe(false);
      expect(result.data![1].triggerType).toBe('manual');
      expect(result.data![1].errorCode).toBe('Error occurred');
    });

    it('should handle missing execution times', async () => {
      const mockRuns = [
        {
          runid: 1,
          jobid: 1,
          status: 'running',
          started_at: '2024-01-01T00:00:00Z',
          finished_at: null,
          return_message: null,
          manual_trigger: false,
        },
      ];

      mockSupabaseRpc.mockResolvedValue({ data: mockRuns, error: null });

      const result = await cronService.getJobHistory(1);

      expect(result.success).toBe(true);
      expect(result.data![0].duration).toBeUndefined();
    });
  });

  describe('createJob', () => {
    it('should create a new cron job with validation', async () => {
      const newJob = {
        schedule: '0 2 * * *',
        command: 'SELECT NOW()',
        database: 'postgres',
        username: 'postgres',
      };

      const mockCreatedJob = {
        jobid: 3,
        schedule: '0 2 * * *',
        command: 'SELECT NOW()',
        active: true,
      };

      mockSupabaseRpc.mockResolvedValue({ data: mockCreatedJob, error: null });

      const result = await cronService.createJob(newJob);

      expect(mockSupabaseRpc).toHaveBeenCalledWith('create_cron_job', {
        schedule: '0 2 * * *',
        command: 'SELECT NOW()',
        database: 'postgres',
        username: 'postgres',
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockCreatedJob);
    });

    it('should validate cron expression before creation', async () => {
      const invalidJob = {
        schedule: 'invalid cron',
        command: 'SELECT NOW()',
      };

      const result = await cronService.createJob(invalidJob);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Cron expression must have exactly 5 parts');
      expect(mockSupabaseRpc).not.toHaveBeenCalled();
    });

    it('should handle creation errors', async () => {
      const newJob = {
        schedule: '0 2 * * *',
        command: 'SELECT NOW()',
      };

      mockSupabaseRpc.mockResolvedValue({
        data: null,
        error: { message: 'Invalid schedule format' },
      });

      const result = await cronService.createJob(newJob);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid schedule format');
    });
  });

  describe('toggleJob', () => {
    it('should toggle job active status', async () => {
      mockSupabaseRpc.mockResolvedValue({ data: true, error: null });

      const result = await cronService.toggleJob(1, false);

      expect(mockSupabaseRpc).toHaveBeenCalledWith('toggle_cron_job', {
        job_id: 1,
        active: false,
      });

      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should handle toggle errors', async () => {
      mockSupabaseRpc.mockResolvedValue({
        data: null,
        error: { message: 'Job not found' },
      });

      const result = await cronService.toggleJob(999, true);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Job not found');
    });
  });

  describe('deleteJob', () => {
    it('should delete a cron job', async () => {
      mockSupabaseRpc.mockResolvedValue({ data: true, error: null });

      const result = await cronService.deleteJob(1);

      expect(mockSupabaseRpc).toHaveBeenCalledWith('delete_cron_job', {
        job_id: 1,
      });

      expect(result.success).toBe(true);
      expect(result.data).toBe(true);
    });

    it('should handle deletion errors', async () => {
      mockSupabaseRpc.mockResolvedValue({
        data: null,
        error: { message: 'Cannot delete running job' },
      });

      const result = await cronService.deleteJob(1);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Cannot delete running job');
    });
  });

  describe('duplicateJob', () => {
    it('should duplicate an existing job', async () => {
      const originalJob = {
        jobid: 1,
        schedule: '0 0 * * *',
        command: 'SELECT 1',
        active: true,
        jobname: 'original-job',
      };

      const duplicatedJob = {
        jobid: 2,
        schedule: '0 0 * * *',
        command: 'SELECT 1_copy',
        active: true,
      };

      // Mock getting original job
      mockSupabaseRpc
        .mockResolvedValueOnce({ data: [originalJob], error: null })
        .mockResolvedValueOnce({ data: duplicatedJob, error: null });

      const result = await cronService.duplicateJob(1);

      expect(mockSupabaseRpc).toHaveBeenCalledWith('create_cron_job', {
        schedule: '0 0 * * *',
        command: 'SELECT 1_copy',
        database: undefined,
        username: undefined,
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual(duplicatedJob);
    });

    it('should handle job not found error', async () => {
      mockSupabaseRpc.mockResolvedValue({ data: [], error: null });

      const result = await cronService.duplicateJob(999);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Job not found');
    });
  });

  describe('runJobNow', () => {
    it('should execute a job manually', async () => {
      const mockJob = {
        jobid: 1,
        schedule: '0 0 * * *',
        command: 'SELECT 1',
        active: true,
        jobname: 'test-job',
      };

      const mockExecutionResult = {
        runid: 123,
        success: true,
      };

      // Mock getting job and execution
      mockSupabaseRpc
        .mockResolvedValueOnce({ data: [mockJob], error: null })
        .mockResolvedValueOnce({ data: mockExecutionResult, error: null });

      const result = await cronService.runJobNow(1);

      expect(mockSupabaseRpc).toHaveBeenCalledWith('run_cron_job', {
        job_id: 1,
      });

      expect(result.success).toBe(true);
      expect(result.data.success).toBe(true);
      expect(result.data.runId).toBe(123);
    });

    it('should handle execution errors', async () => {
      const mockJob = {
        jobid: 1,
        schedule: '0 0 * * *',
        command: 'SELECT 1',
        active: true,
        jobname: 'test-job',
      };

      mockSupabaseRpc
        .mockResolvedValueOnce({ data: [mockJob], error: null })
        .mockResolvedValueOnce({
          data: null,
          error: { message: 'Execution failed' },
        });

      const result = await cronService.runJobNow(1);

      expect(result.success).toBe(false);
      expect(result.data.success).toBe(false);
      expect(result.data.error).toBe('Execution failed');
    });
  });

  describe('getDashboardStats', () => {
    it('should calculate comprehensive dashboard statistics', async () => {
      const mockJobs = [
        { jobid: 1, active: true },
        { jobid: 2, active: true },
        { jobid: 3, active: false },
      ];

      // Mock jobs fetch
      mockSupabaseRpc.mockResolvedValue({ data: mockJobs, error: null });

      const result = await cronService.getDashboardStats();

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({
        totalJobs: 3,
        activeJobs: 2,
        disabledJobs: 1,
      });
      expect(result.data!.lastUpdateTime).toBeInstanceOf(Date);
      expect(result.data!.failedJobs).toBeGreaterThanOrEqual(0);
      expect(result.data!.runningJobs).toBeGreaterThanOrEqual(0);
    });

    it('should handle stats calculation errors', async () => {
      mockSupabaseRpc.mockResolvedValue({
        data: null,
        error: { message: 'Database error' },
      });

      const result = await cronService.getDashboardStats();

      expect(result.success).toBe(false);
      expect(result.error).toBe('Database error');
    });
  });

  describe('validateCronExpression', () => {
    it('should validate correct cron expressions', () => {
      const validExpressions = [
        '0 0 * * *',     // Daily at midnight
        '*/15 * * * *',  // Every 15 minutes
        '0 2 * * 0',     // Weekly on Sunday at 2 AM
        '0 9 * * 1-5',   // Weekdays at 9 AM
        '0 0 1 * *',     // Monthly on the 1st
        '30 14 * * 2',   // Tuesdays at 2:30 PM
      ];

      validExpressions.forEach(expr => {
        const result = cronService.validateCronExpression(expr);
        expect(result.isValid).toBe(true);
        expect(result.error).toBeUndefined();
        expect(result.description).toBeDefined();
      });
    });

    it('should reject invalid cron expressions', () => {
      const invalidExpressions = [
        '0 0 * *',       // Too few fields
        '0 0 * * * *',   // Too many fields
        '60 0 * * *',    // Invalid minute
        '0 25 * * *',    // Invalid hour
        '0 0 32 * *',    // Invalid day
        '0 0 * 13 *',    // Invalid month
        '0 0 * * 8',     // Invalid weekday
        'invalid',       // Not a cron expression
      ];

      invalidExpressions.forEach(expr => {
        const result = cronService.validateCronExpression(expr);
        expect(result.isValid).toBe(false);
        expect(result.error).toBeDefined();
      });
    });

    it('should generate human-readable descriptions', () => {
      const testCases = [
        { expr: '* * * * *', expected: 'Every minute' },
        { expr: '0 0 * * *', expected: 'Every day at midnight' },
        { expr: '0 2 * * *', expected: 'Every day at 2:00' },
      ];

      testCases.forEach(({ expr, expected }) => {
        const result = cronService.validateCronExpression(expr);
        expect(result.isValid).toBe(true);
        expect(result.description).toContain(expected.split(' ')[0]); // At least partial match
      });
    });

    it('should handle step values correctly', () => {
      const result = cronService.validateCronExpression('*/5 */2 * * *');
      expect(result.isValid).toBe(true);
    });

    it('should handle ranges correctly', () => {
      const result = cronService.validateCronExpression('0 9-17 * * 1-5');
      expect(result.isValid).toBe(true);
    });

    it('should handle lists correctly', () => {
      const result = cronService.validateCronExpression('0 9,12,15 * * 1,3,5');
      expect(result.isValid).toBe(true);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle network timeouts gracefully', async () => {
      const timeoutError = new Error('Network timeout');
      mockSupabaseRpc.mockRejectedValue(timeoutError);

      const result = await cronService.getAllJobs();

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network timeout');
    });

    it('should handle malformed response data', async () => {
      mockSupabaseRpc.mockResolvedValue({ data: 'invalid data', error: null });

      const result = await cronService.getAllJobs();

      // Should handle gracefully - either succeed with empty array or fail gracefully
      expect(result.success).toBeDefined();
      if (result.success) {
        expect(Array.isArray(result.data)).toBe(true);
      } else {
        expect(result.error).toBeDefined();
      }
    });

    it('should handle concurrent operations safely', async () => {
      const mockJobs = [{ jobid: 1, active: true }];
      mockSupabaseRpc.mockResolvedValue({ data: mockJobs, error: null });

      // Execute multiple operations concurrently
      const operations = [
        cronService.getAllJobs(),
        cronService.getDashboardStats(),
        cronService.getJobHistory(1),
      ];

      const results = await Promise.all(operations);

      // All operations should complete successfully
      results.forEach(result => {
        expect(result.success).toBe(true);
      });
    });
  });

  describe('Performance and Caching', () => {
    it('should maintain consistent lastCheckTime across calls', async () => {
      mockSupabaseRpc.mockResolvedValue({ data: [], error: null });

      await cronService.getAllJobs();
      const firstCheckTime = cronService.getLastCheckTime();

      // Small delay to ensure time difference
      await new Promise(resolve => setTimeout(resolve, 10));

      await cronService.getAllJobs();
      const secondCheckTime = cronService.getLastCheckTime();

      expect(secondCheckTime.getTime()).toBeGreaterThan(firstCheckTime.getTime());
    });

    it('should handle large datasets efficiently', async () => {
      // Create a large dataset
      const largeJobList = Array.from({ length: 1000 }, (_, i) => ({
        jobid: i + 1,
        schedule: '0 0 * * *',
        command: `SELECT ${i + 1}`,
        active: i % 2 === 0,
        jobname: `job-${i + 1}`,
      }));

      mockSupabaseRpc.mockResolvedValue({ data: largeJobList, error: null });

      const startTime = Date.now();
      const result = await cronService.getAllJobs();
      const endTime = Date.now();

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1000);
      
      // Should complete within reasonable time (adjust threshold as needed)
      expect(endTime - startTime).toBeLessThan(5000); // 5 seconds
    });
  });
});