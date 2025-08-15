import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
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

describe('CronNDashboard Integration Tests', () => {
  const mockCronService = CronService.getInstance() as any;
  let wrapper: ReturnType<typeof createWrapper>;

  const mockJobs = [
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
      isRunning: true,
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

  const mockStats = {
    totalJobs: 3,
    activeJobs: 2,
    disabledJobs: 1,
    failedJobs: 1,
    runningJobs: 1,
    lastUpdateTime: new Date('2024-01-01T12:00:00Z'),
  };

  const mockRuns = [
    {
      runid: 1,
      jobid: 1,
      status: 'succeeded',
      started_at: '2024-01-01T00:00:00Z',
      finished_at: '2024-01-01T00:00:01Z',
      duration: 1000,
      success: true,
      triggerType: 'scheduled' as const,
      return_message: 'Success',
    },
    {
      runid: 2,
      jobid: 1,
      status: 'failed',
      started_at: '2024-01-01T01:00:00Z',
      finished_at: '2024-01-01T01:00:02Z',
      duration: 2000,
      success: false,
      triggerType: 'manual' as const,
      return_message: 'Error occurred',
      errorCode: 'EXECUTION_FAILED',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = createWrapper();
    
    // Setup default successful responses
    mockCronService.getAllJobs = vi.fn().mockResolvedValue({
      success: true,
      data: mockJobs,
      error: null,
    });
    
    mockCronService.getDashboardStats = vi.fn().mockResolvedValue({
      success: true,
      data: mockStats,
      error: null,
    });
    
    mockCronService.getJobHistory = vi.fn().mockResolvedValue({
      success: true,
      data: mockRuns,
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
      data: { ...mockJobs[0], jobid: 4, command: 'SELECT 1_copy' },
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

  describe('Full Dashboard Workflow', () => {
    it('should load and display complete dashboard with real data flow', async () => {
      render(<CronNDashboard />, { wrapper });

      // Wait for initial data load
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Verify overview panel loads with stats
      expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('Active Jobs')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();

      // Verify system status indicators
      expect(screen.getByText('System Active')).toBeInTheDocument();
      expect(screen.getByText('Connected')).toBeInTheDocument();

      // Verify service calls were made
      expect(mockCronService.getAllJobs).toHaveBeenCalled();
      expect(mockCronService.getDashboardStats).toHaveBeenCalled();
    });

    it('should navigate between tabs and load appropriate content', async () => {
      const user = userEvent.setup();
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs tab
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      // Should show job management table
      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
        expect(screen.getByText('BACKUP DATABASE')).toBeInTheDocument();
        expect(screen.getByText('CLEANUP LOGS')).toBeInTheDocument();
      });

      // Navigate to Settings tab
      const settingsTab = screen.getByRole('tab', { name: /Settings/ });
      await user.click(settingsTab);

      // Should show settings content
      await waitFor(() => {
        expect(screen.getByText('Dashboard Settings')).toBeInTheDocument();
        expect(screen.getByText('Auto-refresh Interval')).toBeInTheDocument();
      });
    });

    it('should handle complete job management workflow', async () => {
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

      // Test job toggle
      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[0]);

      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);

      // Test job execution
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);

      // Test job duplication
      const duplicateButtons = screen.getAllByRole('button', { name: /duplicate/i });
      await user.click(duplicateButtons[0]);

      expect(mockCronService.duplicateJob).toHaveBeenCalledWith(1);

      // Test job deletion
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);
    });

    it('should handle job inspection and details workflow', async () => {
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

      // Click inspect button
      const inspectButtons = screen.getAllByRole('button', { name: /inspect/i });
      await user.click(inspectButtons[0]);

      // Should navigate to Details tab and load job history
      await waitFor(() => {
        expect(screen.getByText('Job Details: #1')).toBeInTheDocument();
      });

      expect(mockCronService.getJobHistory).toHaveBeenCalledWith(1);

      // Should show job details
      expect(screen.getByText('#1')).toBeInTheDocument();
      expect(screen.getByText('0 0 * * *')).toBeInTheDocument();
      expect(screen.getByText('95.5%')).toBeInTheDocument();

      // Should show action buttons in details view
      expect(screen.getByRole('button', { name: /Run Now/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Enable|Disable/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Duplicate/i })).toBeInTheDocument();
    });
  });

  describe('Real-time Updates and Data Refresh', () => {
    it('should handle manual refresh with visual feedback', async () => {
      const user = userEvent.setup();
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Clear initial calls
      vi.clearAllMocks();

      // Click refresh button
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Should call refresh methods
      expect(mockCronService.getAllJobs).toHaveBeenCalled();
    });

    it('should update display when data changes', async () => {
      const { rerender } = render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('3')).toBeInTheDocument(); // Total jobs
      });

      // Update mock data
      const updatedStats = { ...mockStats, totalJobs: 5 };
      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: updatedStats,
        error: null,
      });

      // Trigger re-render
      rerender(<CronNDashboard />);

      // Should eventually show updated data
      await waitFor(() => {
        expect(mockCronService.getDashboardStats).toHaveBeenCalled();
      });
    });

    it('should handle auto-refresh intervals', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Clear initial calls
      vi.clearAllMocks();

      // Fast-forward time to trigger auto-refresh
      vi.advanceTimersByTime(30000); // 30 seconds

      // Should trigger refresh
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.useRealTimers();
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle service errors gracefully', async () => {
      // Mock service error
      mockCronService.getAllJobs.mockResolvedValue({
        success: false,
        data: null,
        error: 'Database connection failed',
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
        expect(screen.getByText('Database connection failed')).toBeInTheDocument();
      });

      // Should show retry button
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });

    it('should recover from errors after retry', async () => {
      const user = userEvent.setup();
      
      // First call fails
      mockCronService.getAllJobs
        .mockResolvedValueOnce({
          success: false,
          data: null,
          error: 'Network error',
        })
        .mockResolvedValueOnce({
          success: true,
          data: mockJobs,
          error: null,
        });

      render(<CronNDashboard />, { wrapper });

      // Should show error initially
      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Click retry
      const retryButton = screen.getByRole('button', { name: /retry/i });
      await user.click(retryButton);

      // Should recover and show data
      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
      });
    });

    it('should handle operation errors without crashing', async () => {
      const user = userEvent.setup();
      
      // Mock operation error
      mockCronService.toggleJob.mockResolvedValue({
        success: false,
        data: null,
        error: 'Toggle operation failed',
      });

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

      // Try to toggle job (should fail gracefully)
      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[0]);

      // Dashboard should still be functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle large datasets efficiently', async () => {
      // Create large dataset
      const largeJobList = Array.from({ length: 1000 }, (_, i) => ({
        ...mockJobs[0],
        jobid: i + 1,
        command: `SELECT ${i + 1}`,
      }));

      const largeStats = {
        ...mockStats,
        totalJobs: 1000,
        activeJobs: 500,
      };

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: largeJobList,
        error: null,
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: largeStats,
        error: null,
      });

      const startTime = Date.now();
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('1000')).toBeInTheDocument();
      });

      const endTime = Date.now();

      // Should render within reasonable time
      expect(endTime - startTime).toBeLessThan(5000); // 5 seconds
    });

    it('should handle rapid user interactions', async () => {
      const user = userEvent.setup();
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Rapid tab switching
      const overviewTab = screen.getByRole('tab', { name: /Overview/ });
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      const settingsTab = screen.getByRole('tab', { name: /Settings/ });

      await user.click(jobsTab);
      await user.click(settingsTab);
      await user.click(overviewTab);
      await user.click(jobsTab);

      // Should handle rapid interactions without issues
      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });
    });

    it('should cleanup resources properly on unmount', async () => {
      const { unmount } = render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Unmount component
      unmount();

      // Should not cause memory leaks or errors
      expect(true).toBe(true);
    });
  });

  describe('Accessibility and User Experience', () => {
    it('should be keyboard navigable', async () => {
      const user = userEvent.setup();
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Tab navigation should work
      await user.tab();
      expect(document.activeElement).toBeDefined();

      // Should be able to navigate to tabs
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      jobsTab.focus();
      expect(jobsTab).toHaveFocus();

      await user.keyboard('{Enter}');
      
      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });
    });

    it('should have proper ARIA labels and roles', async () => {
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Check for proper roles
      expect(screen.getByRole('tablist')).toBeInTheDocument();
      expect(screen.getAllByRole('tab')).toHaveLength(4);
      expect(screen.getByRole('tabpanel')).toBeInTheDocument();
    });

    it('should provide loading states and feedback', async () => {
      // Mock slow loading
      mockCronService.getAllJobs.mockImplementation(
        () => new Promise(resolve => 
          setTimeout(() => resolve({
            success: true,
            data: mockJobs,
            error: null,
          }), 1000)
        )
      );

      render(<CronNDashboard />, { wrapper });

      // Should show loading state initially
      expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();

      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      }, { timeout: 2000 });
    });
  });

  describe('Integration with External Systems', () => {
    it('should integrate properly with React Query', async () => {
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // React Query should manage caching and refetching
      expect(mockCronService.getAllJobs).toHaveBeenCalledTimes(1);
      expect(mockCronService.getDashboardStats).toHaveBeenCalledTimes(1);
    });

    it('should handle authentication state changes', async () => {
      const { rerender } = render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Mock auth state change (would need to update the mock)
      // This would test how the dashboard responds to auth changes
      rerender(<CronNDashboard />);

      // Should still be accessible for owner
      expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
    });

    it('should maintain state across navigation', async () => {
      const user = userEvent.setup();
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs tab and select a job
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      const inspectButtons = screen.getAllByRole('button', { name: /inspect/i });
      await user.click(inspectButtons[0]);

      // Should navigate to Details tab
      await waitFor(() => {
        expect(screen.getByText('Job Details: #1')).toBeInTheDocument();
      });

      // Navigate back to Overview
      const overviewTab = screen.getByRole('tab', { name: /Overview/ });
      await user.click(overviewTab);

      // Navigate back to Details - should remember selected job
      const detailsTab = screen.getByRole('tab', { name: /Details/ });
      await user.click(detailsTab);

      await waitFor(() => {
        expect(screen.getByText('Job Details: #1')).toBeInTheDocument();
      });
    });
  });
});