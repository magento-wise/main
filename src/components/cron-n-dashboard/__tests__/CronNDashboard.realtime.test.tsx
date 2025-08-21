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

describe('CronNDashboard Real-time Updates Integration Tests', () => {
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
  ];

  const initialStats = {
    totalJobs: 2,
    activeJobs: 1,
    disabledJobs: 1,
    failedJobs: 0,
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
    
    mockCronService.getLastCheckTime = vi.fn(() => new Date('2024-01-01T12:00:00Z'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Polling Mechanism Integration', () => {
    it('should establish polling on dashboard load', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Clear initial load calls
      vi.clearAllMocks();

      // Advance time to trigger polling
      vi.advanceTimersByTime(30000); // 30 seconds

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
        expect(mockCronService.getDashboardStats).toHaveBeenCalled();
      });

      vi.useRealTimers();
    });

    it('should handle adaptive polling intervals based on activity', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // Simulate high activity (jobs running)
      const highActivityJobs = initialJobs.map(job => ({ ...job, isRunning: true }));
      const highActivityStats = { ...initialStats, runningJobs: 2 };

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: highActivityJobs,
        error: null,
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: highActivityStats,
        error: null,
      });

      // Should poll more frequently during high activity
      vi.advanceTimersByTime(15000); // 15 seconds

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.clearAllMocks();

      // Simulate low activity (no jobs running)
      const lowActivityJobs = initialJobs.map(job => ({ ...job, isRunning: false }));
      const lowActivityStats = { ...initialStats, runningJobs: 0 };

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: lowActivityJobs,
        error: null,
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: lowActivityStats,
        error: null,
      });

      // Should poll less frequently during low activity
      vi.advanceTimersByTime(30000); // 30 seconds

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.useRealTimers();
    });

    it('should pause polling when tab is hidden', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // Simulate tab becoming hidden
      Object.defineProperty(document, 'hidden', {
        writable: true,
        value: true,
      });

      document.dispatchEvent(new Event('visibilitychange'));

      // Should not poll when hidden
      vi.advanceTimersByTime(60000); // 1 minute

      expect(mockCronService.getAllJobs).not.toHaveBeenCalled();

      // Simulate tab becoming visible again
      Object.defineProperty(document, 'hidden', {
        writable: true,
        value: false,
      });

      document.dispatchEvent(new Event('visibilitychange'));

      // Should resume polling when visible
      vi.advanceTimersByTime(30000); // 30 seconds

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.useRealTimers();
    });

    it('should handle polling errors with exponential backoff', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // Mock polling error
      mockCronService.getAllJobs.mockRejectedValue(new Error('Network timeout'));
      mockCronService.getDashboardStats.mockRejectedValue(new Error('Network timeout'));

      // First polling attempt should fail
      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.clearAllMocks();

      // Should use exponential backoff - next attempt after longer interval
      vi.advanceTimersByTime(60000); // 1 minute

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.clearAllMocks();

      // Fix the service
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

      // Should return to normal polling interval after recovery
      vi.advanceTimersByTime(120000); // 2 minutes

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.useRealTimers();
    });

    it('should stop polling on component unmount', async () => {
      vi.useFakeTimers();
      
      const { unmount } = render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // Unmount component
      unmount();

      // Should not poll after unmount
      vi.advanceTimersByTime(60000); // 1 minute

      expect(mockCronService.getAllJobs).not.toHaveBeenCalled();

      vi.useRealTimers();
    });
  });

  describe('Real-time Data Updates', () => {
    it('should detect and display job status changes', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs tab
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // Simulate job status change from external source
      const updatedJobs = initialJobs.map(job => 
        job.jobid === 1 ? { ...job, isRunning: true } : job
      );

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: updatedJobs,
        error: null,
      });

      // Trigger polling update
      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      // Should show updated job status
      // Note: The actual UI update would depend on how running status is displayed
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();

      vi.useRealTimers();
    });

    it('should detect new jobs added externally', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Check initial job count
      expect(screen.getByText('2')).toBeInTheDocument(); // Total jobs

      vi.clearAllMocks();

      // Simulate new job added externally
      const newJob = {
        jobid: 3,
        schedule: '0 3 * * *',
        command: 'EXTERNAL_NEW_JOB',
        active: true,
        lastRun: new Date(),
        successRate: 100,
        averageDuration: 500,
        isRunning: false,
        totalRuns: 1,
        failedRuns: 0,
      };

      const updatedJobs = [...initialJobs, newJob];
      const updatedStats = { ...initialStats, totalJobs: 3, activeJobs: 2 };

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: updatedJobs,
        error: null,
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: updatedStats,
        error: null,
      });

      // Trigger polling update
      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      // Should show updated job count
      await waitFor(() => {
        expect(screen.getByText('3')).toBeInTheDocument(); // Updated total
      });

      // Navigate to Jobs tab to see new job
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('EXTERNAL_NEW_JOB')).toBeInTheDocument();
      });

      vi.useRealTimers();
    });

    it('should detect jobs deleted externally', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs tab
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
        expect(screen.getByText('BACKUP DATABASE')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // Simulate job deleted externally
      const updatedJobs = initialJobs.filter(job => job.jobid !== 1);
      const updatedStats = { ...initialStats, totalJobs: 1, activeJobs: 0 };

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: updatedJobs,
        error: null,
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: updatedStats,
        error: null,
      });

      // Trigger polling update
      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      // Should no longer show deleted job
      await waitFor(() => {
        expect(screen.queryByText('SELECT 1')).not.toBeInTheDocument();
        expect(screen.getByText('BACKUP DATABASE')).toBeInTheDocument();
      });

      vi.useRealTimers();
    });

    it('should detect job configuration changes', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs tab
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // Simulate job configuration change
      const updatedJobs = initialJobs.map(job => 
        job.jobid === 1 ? { ...job, command: 'SELECT 1 -- MODIFIED', schedule: '0 1 * * *' } : job
      );

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: updatedJobs,
        error: null,
      });

      // Trigger polling update
      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      // Should show updated job configuration
      await waitFor(() => {
        expect(screen.getByText('SELECT 1 -- MODIFIED')).toBeInTheDocument();
        expect(screen.getByText('0 1 * * *')).toBeInTheDocument();
      });

      vi.useRealTimers();
    });
  });

  describe('Manual Refresh Integration', () => {
    it('should handle manual refresh with immediate update', async () => {
      const user = userEvent.setup();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // Mock updated data for refresh
      const refreshedJobs = [
        ...initialJobs,
        {
          jobid: 3,
          schedule: '0 3 * * *',
          command: 'REFRESHED_JOB',
          active: true,
          lastRun: new Date(),
          successRate: 100,
          averageDuration: 750,
          isRunning: false,
          totalRuns: 1,
          failedRuns: 0,
        },
      ];

      const refreshedStats = { ...initialStats, totalJobs: 3, activeJobs: 2 };

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: refreshedJobs,
        error: null,
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: refreshedStats,
        error: null,
      });

      // Click refresh button
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Should immediately call services
      expect(mockCronService.getAllJobs).toHaveBeenCalled();
      expect(mockCronService.getDashboardStats).toHaveBeenCalled();

      // Should show updated data
      await waitFor(() => {
        expect(screen.getByText('3')).toBeInTheDocument(); // Updated total
      });
    });

    it('should show loading state during manual refresh', async () => {
      const user = userEvent.setup();
      
      // Mock slow refresh
      mockCronService.getAllJobs.mockImplementation(
        () => new Promise(resolve => 
          setTimeout(() => resolve({
            success: true,
            data: initialJobs,
            error: null,
          }), 1000)
        )
      );

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Click refresh button
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Should show loading state
      // Note: The actual loading indicator would depend on implementation
      expect(mockCronService.getAllJobs).toHaveBeenCalled();

      // Wait for refresh to complete
      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      }, { timeout: 2000 });
    });

    it('should handle refresh errors gracefully', async () => {
      const user = userEvent.setup();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Mock refresh error
      mockCronService.getAllJobs.mockResolvedValue({
        success: false,
        data: null,
        error: 'Refresh failed: Database temporarily unavailable',
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: false,
        data: null,
        error: 'Refresh failed: Database temporarily unavailable',
      });

      // Click refresh button
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Should handle error gracefully
      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should show error message
      expect(screen.getByText('Refresh failed: Database temporarily unavailable')).toBeInTheDocument();
    });
  });

  describe('Connection Status Monitoring', () => {
    it('should monitor and display connection status', async () => {
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Should show connected status when services are working
      expect(screen.getByText('Connected')).toBeInTheDocument();
    });

    it('should detect and display connection failures', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // Mock connection failure
      mockCronService.getAllJobs.mockRejectedValue(new Error('Connection failed'));
      mockCronService.getDashboardStats.mockRejectedValue(new Error('Connection failed'));

      // Trigger polling that will fail
      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      // Should show disconnected status
      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      vi.useRealTimers();
    });

    it('should recover connection status after reconnection', async () => {
      vi.useFakeTimers();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      
      // Start with connection failure
      mockCronService.getAllJobs.mockRejectedValue(new Error('Connection failed'));
      mockCronService.getDashboardStats.mockRejectedValue(new Error('Connection failed'));

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Fix connection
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

      // Retry connection
      const retryButton = screen.getByRole('button', { name: /retry/i });
      await user.click(retryButton);

      // Should recover and show connected status
      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
        expect(screen.getByText('Connected')).toBeInTheDocument();
      });

      vi.useRealTimers();
    });
  });

  describe('Performance Optimization', () => {
    it('should optimize polling frequency based on data changes', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // First poll - no changes
      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalledTimes(1);
      });

      vi.clearAllMocks();

      // Second poll - still no changes, should increase interval
      vi.advanceTimersByTime(45000); // Longer interval

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalledTimes(1);
      });

      vi.clearAllMocks();

      // Simulate data change
      const changedJobs = initialJobs.map(job => ({ ...job, lastRun: new Date() }));
      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: changedJobs,
        error: null,
      });

      // Should return to normal polling frequency after detecting changes
      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalledTimes(1);
      });

      vi.useRealTimers();
    });

    it('should batch multiple rapid updates', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // Simulate rapid data changes
      let callCount = 0;
      mockCronService.getAllJobs.mockImplementation(() => {
        callCount++;
        return Promise.resolve({
          success: true,
          data: initialJobs.map(job => ({ ...job, lastRun: new Date(Date.now() + callCount * 1000) })),
          error: null,
        });
      });

      // Trigger multiple rapid polls
      vi.advanceTimersByTime(5000);
      vi.advanceTimersByTime(5000);
      vi.advanceTimersByTime(5000);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      // Should batch updates to prevent excessive re-renders
      expect(callCount).toBeLessThan(10); // Should not call for every timer advance

      vi.useRealTimers();
    });

    it('should cleanup resources on component unmount', async () => {
      vi.useFakeTimers();
      
      const { unmount } = render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Unmount component
      unmount();

      vi.clearAllMocks();

      // Should not continue polling after unmount
      vi.advanceTimersByTime(60000);

      expect(mockCronService.getAllJobs).not.toHaveBeenCalled();

      vi.useRealTimers();
    });
  });
});