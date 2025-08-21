import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import CronNDashboard from '../CronNDashboard';
import CronService from '../services/cronService';

// Mock dependencies
vi.mock('../services/cronService');
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'test-user' } }),
}));
vi.mock('@/hooks/useOwnerAccess', () => ({
  useOwnerAccess: () => ({ isOwner: true, loading: false }),
}));
vi.mock('@/hooks/use-toast', () => ({
  toast: vi.fn(),
}));

// Create a wrapper for React Query
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('CronNDashboard End-to-End Integration Tests', () => {
  const mockCronService = CronService.getInstance() as any;
  let wrapper: ReturnType<typeof createWrapper>;

  const initialJobs = [
    {
      jobid: 1,
      schedule: '0 0 * * *',
      command: 'SELECT 1',
      nodename: null,
      nodeport: null,
      database: 'postgres',
      username: 'postgres',
      active: true,
      lastRun: new Date('2024-01-01T00:00:00Z'),
      successRate: 95.5,
      averageDuration: 1000,
      isRunning: false,
      totalRuns: 10,
      failedRuns: 1,
    },
    {
      jobid: 2,
      schedule: '*/15 * * * *',
      command: 'BACKUP DATABASE',
      nodename: null,
      nodeport: null,
      database: 'postgres',
      username: 'postgres',
      active: false,
      lastRun: new Date('2024-01-01T01:00:00Z'),
      successRate: 75.0,
      averageDuration: 2000,
      isRunning: false,
      totalRuns: 8,
      failedRuns: 2,
    },
    {
      jobid: 3,
      schedule: '0 2 * * 0',
      command: 'CLEANUP LOGS',
      nodename: null,
      nodeport: null,
      database: 'postgres',
      username: 'postgres',
      active: true,
      lastRun: new Date('2024-01-01T02:00:00Z'),
      successRate: 60.0,
      averageDuration: 500,
      isRunning: false,
      totalRuns: 5,
      failedRuns: 2,
    },
  ];

  const initialStats = {
    totalJobs: 3,
    activeJobs: 2,
    disabledJobs: 1,
    failedJobs: 1,
    runningJobs: 0,
    lastUpdateTime: new Date('2024-01-01T12:00:00Z'),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = createWrapper();
    
    // Setup default successful responses
    mockCronService.getAllJobs = vi.fn().mockResolvedValue({
      success: true,
      data: initialJobs,
      error: null,
    });
    
    mockCronService.getDashboardStats = vi.fn().mockResolvedValue({
      success: true,
      data: initialStats,
      error: null,
    });
    
    mockCronService.getJobHistory = vi.fn().mockResolvedValue({
      success: true,
      data: [],
      error: null,
    });
    
    mockCronService.toggleJob = vi.fn().mockResolvedValue({
      success: true,
      data: true,
      error: null,
    });
    
    mockCronService.deleteJob = vi.fn().mockResolvedValue({
      success: true,
      data: true,
      error: null,
    });
    
    mockCronService.duplicateJob = vi.fn().mockResolvedValue({
      success: true,
      data: { ...initialJobs[0], jobid: 4, command: 'SELECT 1_copy' },
      error: null,
    });
    
    mockCronService.runJobNow = vi.fn().mockResolvedValue({
      success: true,
      data: { success: true, message: 'Job executed successfully', runId: 123 },
      error: null,
    });
    
    mockCronService.getLastCheckTime = vi.fn(() => new Date('2024-01-01T12:00:00Z'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Complete Dashboard Lifecycle', () => {
    it('should handle complete dashboard session from start to finish', async () => {
      const user = userEvent.setup();
      
      // 1. Initial Dashboard Load
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Verify initial overview
      expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('Active Jobs')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('System Active')).toBeInTheDocument();
      expect(screen.getByText('Connected')).toBeInTheDocument();

      // 2. Navigate to Jobs Management
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
        expect(screen.getByText('BACKUP DATABASE')).toBeInTheDocument();
        expect(screen.getByText('CLEANUP LOGS')).toBeInTheDocument();
      });

      // 3. Perform Job Operations
      
      // 3a. Run a job manually
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);

      // 3b. Toggle job status
      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[1]); // Enable the disabled job
      expect(mockCronService.toggleJob).toHaveBeenCalledWith(2, true);

      // 3c. Duplicate a job
      const duplicateButtons = screen.getAllByRole('button', { name: /duplicate/i });
      await user.click(duplicateButtons[0]);
      expect(mockCronService.duplicateJob).toHaveBeenCalledWith(1);

      // 4. Inspect Job Details
      const inspectButtons = screen.getAllByRole('button', { name: /inspect/i });
      await user.click(inspectButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('Job Details: #1')).toBeInTheDocument();
      });

      // Verify job details are displayed
      expect(screen.getByText('#1')).toBeInTheDocument();
      expect(screen.getByText('0 0 * * *')).toBeInTheDocument();
      expect(screen.getByText('95.5%')).toBeInTheDocument();

      // 5. Perform actions from details view
      const detailsRunButton = screen.getByRole('button', { name: /Run Now/i });
      await user.click(detailsRunButton);
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);

      const detailsToggleButton = screen.getByRole('button', { name: /Disable/i });
      await user.click(detailsToggleButton);
      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);

      const detailsDuplicateButton = screen.getByRole('button', { name: /Duplicate/i });
      await user.click(detailsDuplicateButton);
      expect(mockCronService.duplicateJob).toHaveBeenCalledWith(1);

      // 6. Navigate to Settings
      const settingsTab = screen.getByRole('tab', { name: /Settings/ });
      await user.click(settingsTab);

      await waitFor(() => {
        expect(screen.getByText('Dashboard Settings')).toBeInTheDocument();
      });

      // Verify settings content
      expect(screen.getByText('Auto-refresh Interval')).toBeInTheDocument();
      expect(screen.getByText('Real-time Updates')).toBeInTheDocument();
      expect(screen.getByText('Database Connection')).toBeInTheDocument();

      // 7. Return to Overview and verify state
      const overviewTab = screen.getByRole('tab', { name: /Overview/ });
      await user.click(overviewTab);

      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      });

      // 8. Test refresh functionality
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Should trigger data refresh
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
        expect(mockCronService.getDashboardStats).toHaveBeenCalled();
      });

      // 9. Final verification - dashboard should be fully functional
      expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      expect(screen.getByText('System Active')).toBeInTheDocument();
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });

    it('should handle complete error and recovery cycle', async () => {
      const user = userEvent.setup();
      
      // 1. Start with service failure
      mockCronService.getAllJobs.mockResolvedValue({
        success: false,
        data: null,
        error: 'Database connection failed',
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: false,
        data: null,
        error: 'Database connection failed',
      });

      render(<CronNDashboard />, { wrapper });

      // 2. Should show error state
      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
        expect(screen.getByText('Database connection failed')).toBeInTheDocument();
      });

      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();

      // 3. Fix service and retry
      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: initialJobs,
        error: null,
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: initialStats,
        error: null,
      });

      const retryButton = screen.getByRole('button', { name: /retry/i });
      await user.click(retryButton);

      // 4. Should recover to normal state
      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
      });

      // 5. Verify full functionality after recovery
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // Should be able to perform operations
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);

      // 6. Test partial failure scenario
      mockCronService.getDashboardStats.mockResolvedValue({
        success: false,
        data: null,
        error: 'Stats service temporarily unavailable',
      });

      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Should show error but jobs should still work
      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Jobs functionality should remain
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });

    it('should handle authentication state changes during session', async () => {
      const user = userEvent.setup();
      
      // 1. Start with authenticated owner
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // 2. Navigate and perform operations
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // 3. Simulate auth state change (user logout)
      vi.mocked(vi.importMock('@/hooks/useAuth')).mockReturnValue({
        useAuth: () => ({ user: null }),
      });

      // 4. Trigger re-render
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // 5. Should handle auth change gracefully
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // 6. Simulate owner access loss
      vi.mocked(vi.importMock('@/hooks/useOwnerAccess')).mockReturnValue({
        useOwnerAccess: () => ({ isOwner: false, loading: false }),
      });

      // Trigger another refresh
      await user.click(refreshButton);

      // Should still render but potentially with limited functionality
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });
    });

    it('should handle real-time updates and polling lifecycle', async () => {
      vi.useFakeTimers();
      const user = userEvent.setup();
      
      // 1. Initial load with polling setup
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // 2. Simulate polling interval
      vi.advanceTimersByTime(30000); // 30 seconds

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      // 3. Simulate job status change from external source
      const updatedJobs = initialJobs.map(job => 
        job.jobid === 1 ? { ...job, isRunning: true } : job
      );

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: updatedJobs,
        error: null,
      });

      // 4. Next polling cycle should pick up changes
      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalledTimes(2);
      });

      // 5. Test tab visibility change
      Object.defineProperty(document, 'hidden', {
        writable: true,
        value: true,
      });

      document.dispatchEvent(new Event('visibilitychange'));

      // Should pause polling when hidden
      vi.advanceTimersByTime(60000);
      expect(mockCronService.getAllJobs).toHaveBeenCalledTimes(2); // No additional calls

      // 6. Resume when visible
      Object.defineProperty(document, 'hidden', {
        writable: true,
        value: false,
      });

      document.dispatchEvent(new Event('visibilitychange'));

      vi.advanceTimersByTime(30000);
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalledTimes(3);
      });

      vi.useRealTimers();
    });

    it('should handle complex multi-operation scenarios', async () => {
      const user = userEvent.setup();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs tab
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // Perform multiple rapid operations
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      const toggleSwitches = screen.getAllByRole('switch');
      const duplicateButtons = screen.getAllByRole('button', { name: /duplicate/i });

      // Rapid fire operations
      await user.click(runButtons[0]);
      await user.click(toggleSwitches[0]);
      await user.click(duplicateButtons[0]);
      await user.click(runButtons[1]);
      await user.click(toggleSwitches[1]);

      // Should handle all operations
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(2);
      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);
      expect(mockCronService.toggleJob).toHaveBeenCalledWith(2, true);
      expect(mockCronService.duplicateJob).toHaveBeenCalledWith(1);

      // Navigate between tabs rapidly
      const overviewTab = screen.getByRole('tab', { name: /Overview/ });
      const settingsTab = screen.getByRole('tab', { name: /Settings/ });

      await user.click(overviewTab);
      await user.click(settingsTab);
      await user.click(jobsTab);
      await user.click(overviewTab);

      // Should handle rapid navigation without issues
      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      });
    });

    it('should handle performance stress testing', async () => {
      const user = userEvent.setup();
      
      // Create large dataset for stress testing
      const stressJobs = Array.from({ length: 1000 }, (_, i) => ({
        ...initialJobs[0],
        jobid: i + 1,
        command: `STRESS_TEST_JOB_${i}`,
        schedule: `${i % 60} ${i % 24} * * *`,
        active: i % 2 === 0,
        isRunning: i % 100 === 0, // 1% running
        successRate: 50 + (i % 50), // Varied success rates
      }));

      const stressStats = {
        totalJobs: 1000,
        activeJobs: 500,
        disabledJobs: 500,
        failedJobs: 50,
        runningJobs: 10,
        lastUpdateTime: new Date(),
      };

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: stressJobs,
        error: null,
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: stressStats,
        error: null,
      });

      const startTime = Date.now();
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      }, { timeout: 10000 });

      const loadTime = Date.now() - startTime;

      // Should load within reasonable time even with large dataset
      expect(loadTime).toBeLessThan(5000); // 5 seconds

      // Navigate to Jobs tab
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('STRESS_TEST_JOB_0')).toBeInTheDocument();
      });

      // Should still be responsive
      const inspectButtons = screen.getAllByRole('button', { name: /inspect/i });
      const interactionStart = Date.now();
      await user.click(inspectButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('Job Details: #1')).toBeInTheDocument();
      });

      const interactionTime = Date.now() - interactionStart;
      expect(interactionTime).toBeLessThan(2000); // 2 seconds for interaction
    });
  });

  describe('Data Consistency and State Management', () => {
    it('should maintain data consistency across all operations', async () => {
      const user = userEvent.setup();
      let currentJobs = [...initialJobs];
      let currentStats = { ...initialStats };

      // Mock dynamic responses that update based on operations
      mockCronService.getAllJobs.mockImplementation(() => 
        Promise.resolve({ success: true, data: currentJobs, error: null })
      );

      mockCronService.getDashboardStats.mockImplementation(() => 
        Promise.resolve({ success: true, data: currentStats, error: null })
      );

      mockCronService.deleteJob.mockImplementation((jobId: number) => {
        currentJobs = currentJobs.filter(job => job.jobid !== jobId);
        currentStats.totalJobs = currentJobs.length;
        currentStats.activeJobs = currentJobs.filter(job => job.active).length;
        currentStats.disabledJobs = currentJobs.filter(job => !job.active).length;
        return Promise.resolve({ success: true, data: true, error: null });
      });

      mockCronService.toggleJob.mockImplementation((jobId: number, active: boolean) => {
        currentJobs = currentJobs.map(job => 
          job.jobid === jobId ? { ...job, active } : job
        );
        currentStats.activeJobs = currentJobs.filter(job => job.active).length;
        currentStats.disabledJobs = currentJobs.filter(job => !job.active).length;
        return Promise.resolve({ success: true, data: true, error: null });
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Initial state verification
      expect(screen.getByText('3')).toBeInTheDocument(); // Total jobs

      // Navigate to Jobs tab
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // Delete a job
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      // Navigate back to overview
      const overviewTab = screen.getByRole('tab', { name: /Overview/ });
      await user.click(overviewTab);

      // Trigger refresh to see updated stats
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Should show updated count
      await waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument(); // Updated total
      });

      // Navigate back to jobs and verify deletion
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.queryByText('SELECT 1')).not.toBeInTheDocument();
        expect(screen.getByText('BACKUP DATABASE')).toBeInTheDocument();
        expect(screen.getByText('CLEANUP LOGS')).toBeInTheDocument();
      });
    });
  });
});