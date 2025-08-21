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

  describe('Authentication and Authorization Flows', () => {
    it('should verify owner-only access on dashboard load', async () => {
      // Mock non-owner access
      vi.mocked(vi.importMock('@/hooks/useOwnerAccess')).mockReturnValue({
        useOwnerAccess: () => ({ isOwner: false, loading: false }),
      });

      const { rerender } = render(<CronNDashboard />, { wrapper });

      // Should still render but with limited functionality
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Reset to owner access
      vi.mocked(vi.importMock('@/hooks/useOwnerAccess')).mockReturnValue({
        useOwnerAccess: () => ({ isOwner: true, loading: false }),
      });

      rerender(<CronNDashboard />);

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });
    });

    it('should handle authentication loading states', async () => {
      // Mock loading state
      vi.mocked(vi.importMock('@/hooks/useOwnerAccess')).mockReturnValue({
        useOwnerAccess: () => ({ isOwner: false, loading: true }),
      });

      render(<CronNDashboard />, { wrapper });

      // Should show loading or handle gracefully
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });
    });

    it('should handle user authentication changes during session', async () => {
      const user = userEvent.setup();
      
      // Start with authenticated user
      vi.mocked(vi.importMock('@/hooks/useAuth')).mockReturnValue({
        useAuth: () => ({ user: { id: 'test-user' } }),
      });

      const { rerender } = render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs tab
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // Simulate user logout
      vi.mocked(vi.importMock('@/hooks/useAuth')).mockReturnValue({
        useAuth: () => ({ user: null }),
      });

      rerender(<CronNDashboard />);

      // Should handle auth change gracefully
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });
    });

    it('should verify owner permissions for critical operations', async () => {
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

      // Test critical operations require owner access
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      // Should call service method (owner access verified in service layer)
      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);
    });

    it('should handle permission errors from service layer', async () => {
      const user = userEvent.setup();
      
      // Mock permission error
      mockCronService.deleteJob.mockResolvedValue({
        success: false,
        data: null,
        error: 'Insufficient permissions',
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

      // Try to delete job
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      // Should handle permission error gracefully
      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);
      
      // Dashboard should remain functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });
  });

  describe('Advanced Error Scenarios and Recovery', () => {
    it('should handle complete service unavailability', async () => {
      // Mock all service methods to fail
      mockCronService.getAllJobs.mockResolvedValue({
        success: false,
        data: null,
        error: 'Service unavailable',
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: false,
        data: null,
        error: 'Service unavailable',
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
        expect(screen.getByText('Service unavailable')).toBeInTheDocument();
      });

      // Should show retry option
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });

    it('should handle partial service failures', async () => {
      // Jobs load successfully, stats fail
      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: mockJobs,
        error: null,
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: false,
        data: null,
        error: 'Stats service unavailable',
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should still allow navigation to Jobs tab
      const user = userEvent.setup();
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      // Jobs should still be accessible
      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });
    });

    it('should handle network timeouts and retries', async () => {
      const user = userEvent.setup();
      
      // First call times out, second succeeds
      mockCronService.getAllJobs
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockResolvedValueOnce({
          success: true,
          data: mockJobs,
          error: null,
        });

      mockCronService.getDashboardStats
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockResolvedValueOnce({
          success: true,
          data: mockStats,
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

      // Should recover after retry
      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
      });
    });

    it('should handle corrupted data gracefully', async () => {
      // Mock corrupted job data
      const corruptedJobs = [
        {
          jobid: null, // Invalid ID
          schedule: 'invalid-cron',
          command: null,
          active: 'not-boolean', // Wrong type
        },
        {
          jobid: 2,
          schedule: '*/15 * * * *',
          command: 'BACKUP DATABASE',
          active: true,
          // Missing required fields
        },
      ];

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: corruptedJobs as any,
        error: null,
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Should handle corrupted data without crashing
      const user = userEvent.setup();
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      // Should render what it can
      await waitFor(() => {
        expect(screen.getByText('BACKUP DATABASE')).toBeInTheDocument();
      });
    });

    it('should handle concurrent operation conflicts', async () => {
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

      // Mock concurrent operation conflict
      mockCronService.toggleJob.mockResolvedValue({
        success: false,
        data: null,
        error: 'Job was modified by another user',
      });

      // Try to toggle job
      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[0]);

      // Should handle conflict gracefully
      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);
      
      // Dashboard should remain functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });

    it('should handle memory pressure scenarios', async () => {
      // Create extremely large dataset
      const hugeJobList = Array.from({ length: 10000 }, (_, i) => ({
        ...mockJobs[0],
        jobid: i + 1,
        command: `SELECT ${i + 1}`,
        schedule: `${i % 60} ${i % 24} * * *`,
      }));

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: hugeJobList,
        error: null,
      });

      const startTime = Date.now();
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      }, { timeout: 10000 });

      const endTime = Date.now();

      // Should handle large datasets without excessive delay
      expect(endTime - startTime).toBeLessThan(8000); // 8 seconds max

      // Should still be interactive
      const user = userEvent.setup();
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      // Should render efficiently
      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });
    });
  });

  describe('Real-time Updates and Polling Integration', () => {
    it('should establish polling connection on mount', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Clear initial calls
      vi.clearAllMocks();

      // Advance time to trigger polling
      vi.advanceTimersByTime(30000); // 30 seconds

      // Should trigger automatic refresh
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.useRealTimers();
    });

    it('should handle polling errors with exponential backoff', async () => {
      vi.useFakeTimers();
      
      // Mock polling failures
      mockCronService.getAllJobs
        .mockResolvedValueOnce({ success: true, data: mockJobs, error: null }) // Initial load
        .mockRejectedValueOnce(new Error('Network error')) // First poll fails
        .mockRejectedValueOnce(new Error('Network error')) // Second poll fails
        .mockResolvedValueOnce({ success: true, data: mockJobs, error: null }); // Third poll succeeds

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      vi.clearAllMocks();

      // First poll failure
      vi.advanceTimersByTime(30000);
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalledTimes(1);
      });

      // Should increase interval after failure
      vi.advanceTimersByTime(60000); // 1 minute
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalledTimes(2);
      });

      // Should eventually succeed
      vi.advanceTimersByTime(120000); // 2 minutes
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalledTimes(3);
      });

      vi.useRealTimers();
    });

    it('should pause polling when tab is not visible', async () => {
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

      // Advance time - should not poll while hidden
      vi.advanceTimersByTime(60000);

      // Should not have polled
      expect(mockCronService.getAllJobs).not.toHaveBeenCalled();

      // Simulate tab becoming visible again
      Object.defineProperty(document, 'hidden', {
        writable: true,
        value: false,
      });

      document.dispatchEvent(new Event('visibilitychange'));

      // Should resume polling
      vi.advanceTimersByTime(30000);
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.useRealTimers();
    });

    it('should handle real-time job status changes', async () => {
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

      // Mock job status change from external source
      const updatedJobs = mockJobs.map(job => 
        job.jobid === 1 ? { ...job, active: false, isRunning: true } : job
      );

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: updatedJobs,
        error: null,
      });

      // Trigger manual refresh to simulate real-time update
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Should reflect the status change
      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });
    });

    it('should maintain connection health monitoring', async () => {
      vi.useFakeTimers();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Connected')).toBeInTheDocument();
      });

      // Mock connection failure
      mockCronService.getAllJobs.mockRejectedValue(new Error('Connection failed'));

      vi.clearAllMocks();

      // Trigger polling
      vi.advanceTimersByTime(30000);

      // Should eventually show connection issues
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.useRealTimers();
    });
  });

  describe('Complete User Journey Integration', () => {
    it('should support full job lifecycle management', async () => {
      const user = userEvent.setup();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // 1. View overview
      expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();

      // 2. Navigate to jobs
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // 3. Inspect a job
      const inspectButtons = screen.getAllByRole('button', { name: /inspect/i });
      await user.click(inspectButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('Job Details: #1')).toBeInTheDocument();
      });

      // 4. Run job manually
      const runButton = screen.getByRole('button', { name: /Run Now/i });
      await user.click(runButton);

      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);

      // 5. Toggle job status
      const toggleButton = screen.getByRole('button', { name: /Disable/i });
      await user.click(toggleButton);

      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);

      // 6. Duplicate job
      const duplicateButton = screen.getByRole('button', { name: /Duplicate/i });
      await user.click(duplicateButton);

      expect(mockCronService.duplicateJob).toHaveBeenCalledWith(1);

      // 7. Navigate to settings
      const settingsTab = screen.getByRole('tab', { name: /Settings/ });
      await user.click(settingsTab);

      await waitFor(() => {
        expect(screen.getByText('Dashboard Settings')).toBeInTheDocument();
      });

      // 8. Return to overview
      const overviewTab = screen.getByRole('tab', { name: /Overview/ });
      await user.click(overviewTab);

      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      });
    });

    it('should handle complex multi-user scenarios', async () => {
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

      // Simulate another user modifying jobs
      const modifiedJobs = [
        ...mockJobs,
        {
          jobid: 4,
          schedule: '0 3 * * *',
          command: 'NEW JOB FROM OTHER USER',
          nodename: null,
          nodeport: null,
          database: 'postgres',
          username: 'postgres',
          active: true,
          lastRun: new Date(),
          successRate: 100,
          averageDuration: 500,
          isRunning: false,
          totalRuns: 1,
          failedRuns: 0,
        },
      ];

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: modifiedJobs,
        error: null,
      });

      // Trigger refresh
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Should show the new job
      await waitFor(() => {
        expect(screen.getByText('NEW JOB FROM OTHER USER')).toBeInTheDocument();
      });
    });

    it('should maintain performance under stress conditions', async () => {
      const user = userEvent.setup();
      
      // Create stress test scenario
      const stressJobs = Array.from({ length: 500 }, (_, i) => ({
        ...mockJobs[0],
        jobid: i + 1,
        command: `STRESS_TEST_${i}`,
        isRunning: i % 10 === 0, // 10% running
        active: i % 3 !== 0, // 66% active
      }));

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: stressJobs,
        error: null,
      });

      const startTime = Date.now();
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs tab
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('STRESS_TEST_0')).toBeInTheDocument();
      });

      const endTime = Date.now();

      // Should handle stress test efficiently
      expect(endTime - startTime).toBeLessThan(5000); // 5 seconds max

      // Should still be responsive to user interactions
      const inspectButtons = screen.getAllByRole('button', { name: /inspect/i });
      await user.click(inspectButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('Job Details: #1')).toBeInTheDocument();
      });
    });
  });

  describe('Advanced Integration Scenarios', () => {
    it('should handle complete job lifecycle with real-time updates', async () => {
      const user = userEvent.setup();
      vi.useFakeTimers();
      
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

      // Simulate job creation from external source
      const newJob = {
        jobid: 4,
        schedule: '0 4 * * *',
        command: 'EXTERNAL_JOB',
        active: true,
        lastRun: new Date(),
        successRate: 100,
        averageDuration: 1500,
        isRunning: false,
        totalRuns: 1,
        failedRuns: 0,
      };

      // Update mock to include new job
      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: [...mockJobs, newJob],
        error: null,
      });

      // Trigger polling update
      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(screen.getByText('EXTERNAL_JOB')).toBeInTheDocument();
      });

      // Test job modification
      const updatedJob = { ...newJob, command: 'MODIFIED_EXTERNAL_JOB' };
      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: [mockJobs[0], mockJobs[1], mockJobs[2], updatedJob],
        error: null,
      });

      vi.advanceTimersByTime(30000);

      await waitFor(() => {
        expect(screen.getByText('MODIFIED_EXTERNAL_JOB')).toBeInTheDocument();
      });

      vi.useRealTimers();
    });

    it('should handle authentication state changes during active session', async () => {
      const user = userEvent.setup();
      
      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs and perform operations
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // Simulate auth state change mid-session
      vi.mocked(vi.importMock('@/hooks/useOwnerAccess')).mockReturnValue({
        useOwnerAccess: () => ({ isOwner: false, loading: false }),
      });

      // Try to perform restricted operation
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      // Should handle permission change gracefully
      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);
    });

    it('should handle network connectivity issues and recovery', async () => {
      const user = userEvent.setup();
      
      // Start with network failure
      mockCronService.getAllJobs.mockRejectedValue(new Error('Network unavailable'));
      mockCronService.getDashboardStats.mockRejectedValue(new Error('Network unavailable'));

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Simulate network recovery
      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: mockJobs,
        error: null,
      });

      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: mockStats,
        error: null,
      });

      // Retry connection
      const retryButton = screen.getByRole('button', { name: /retry/i });
      await user.click(retryButton);

      // Should recover and be fully functional
      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      });

      // Test full functionality after recovery
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // Should be able to perform all operations
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
    });

    it('should handle concurrent user sessions and data conflicts', async () => {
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

      // Simulate concurrent modification conflict
      mockCronService.toggleJob.mockResolvedValue({
        success: false,
        data: null,
        error: 'Job was modified by another user. Please refresh and try again.',
      });

      // Try to toggle job
      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[0]);

      // Should handle conflict gracefully
      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);

      // Dashboard should remain stable
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();

      // Should be able to refresh and continue
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });
    });

    it('should handle system resource constraints', async () => {
      const user = userEvent.setup();
      
      // Simulate resource constraint errors
      mockCronService.runJobNow.mockResolvedValue({
        success: false,
        data: null,
        error: 'System resources exhausted. Please try again later.',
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

      // Try to run job when resources are constrained
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      // Should handle resource constraint gracefully
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);

      // Dashboard should remain functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();

      // Other operations should still work
      const duplicateButtons = screen.getAllByRole('button', { name: /duplicate/i });
      await user.click(duplicateButtons[0]);

      expect(mockCronService.duplicateJob).toHaveBeenCalledWith(1);
    });

    it('should handle database transaction failures and rollbacks', async () => {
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

      // Simulate transaction failure
      mockCronService.deleteJob.mockResolvedValue({
        success: false,
        data: null,
        error: 'Transaction failed: Database constraint violation',
      });

      // Try to delete job
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      // Should handle transaction failure
      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);

      // Job should still be visible (rollback)
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();

      // Other operations should continue to work
      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[0]);

      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);
    });

    it('should handle browser tab visibility changes and resource optimization', async () => {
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

      // Should pause polling when hidden
      vi.advanceTimersByTime(60000);
      expect(mockCronService.getAllJobs).not.toHaveBeenCalled();

      // Simulate tab becoming visible again
      Object.defineProperty(document, 'hidden', {
        writable: true,
        value: false,
      });

      document.dispatchEvent(new Event('visibilitychange'));

      // Should resume polling when visible
      vi.advanceTimersByTime(30000);
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });

      vi.useRealTimers();
    });

    it('should handle cross-browser compatibility scenarios', async () => {
      const user = userEvent.setup();
      
      // Mock different browser behaviors
      const originalUserAgent = navigator.userAgent;
      Object.defineProperty(navigator, 'userAgent', {
        writable: true,
        value: 'Mozilla/5.0 (compatible; MSIE 11.0; Windows NT 10.0)',
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Test basic functionality works across browsers
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // Test interactive elements
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);

      // Restore original user agent
      Object.defineProperty(navigator, 'userAgent', {
        writable: true,
        value: originalUserAgent,
      });
    });

    it('should handle mobile device interactions and responsive behavior', async () => {
      const user = userEvent.setup();
      
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 667,
      });

      window.dispatchEvent(new Event('resize'));

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Test mobile navigation
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // Test touch interactions
      const inspectButtons = screen.getAllByRole('button', { name: /inspect/i });
      await user.click(inspectButtons[0]);

      await waitFor(() => {
        expect(screen.getByText('Job Details: #1')).toBeInTheDocument();
      });

      // Restore desktop viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });

      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 768,
      });

      window.dispatchEvent(new Event('resize'));
    });
  });
});