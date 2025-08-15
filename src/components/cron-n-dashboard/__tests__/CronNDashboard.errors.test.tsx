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

describe('CronNDashboard Error Scenario Integration Tests', () => {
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
  ];

  const mockStats = {
    totalJobs: 1,
    activeJobs: 1,
    disabledJobs: 0,
    failedJobs: 0,
    runningJobs: 0,
    lastUpdateTime: new Date('2024-01-01T12:00:00Z'),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = createWrapper();
    
    mockCronService.getLastCheckTime = vi.fn(() => new Date('2024-01-01T12:00:00Z'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Network and Connectivity Errors', () => {
    it('should handle complete network failure on initial load', async () => {
      // Mock complete network failure
      mockCronService.getAllJobs = vi.fn().mockRejectedValue(new Error('Network Error: ERR_NETWORK'));
      mockCronService.getDashboardStats = vi.fn().mockRejectedValue(new Error('Network Error: ERR_NETWORK'));

      render(<CronNDashboard />, { wrapper });

      // Should show error state
      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should provide retry option
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });

    it('should handle intermittent network failures', async () => {
      const user = userEvent.setup();
      
      // Start with working network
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

      // Simulate network failure during operation
      mockCronService.runJobNow = vi.fn().mockRejectedValue(new Error('Network timeout'));

      // Try to run job
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      // Should handle network failure gracefully
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
      
      // Dashboard should remain functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });

    it('should handle DNS resolution failures', async () => {
      // Mock DNS failure
      mockCronService.getAllJobs = vi.fn().mockRejectedValue(new Error('DNS_PROBE_FINISHED_NXDOMAIN'));
      mockCronService.getDashboardStats = vi.fn().mockRejectedValue(new Error('DNS_PROBE_FINISHED_NXDOMAIN'));

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should show appropriate error message
      expect(screen.getByText('DNS_PROBE_FINISHED_NXDOMAIN')).toBeInTheDocument();
    });

    it('should handle SSL/TLS certificate errors', async () => {
      // Mock SSL certificate error
      mockCronService.getAllJobs = vi.fn().mockRejectedValue(new Error('SSL certificate verification failed'));
      mockCronService.getDashboardStats = vi.fn().mockRejectedValue(new Error('SSL certificate verification failed'));

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should show SSL error message
      expect(screen.getByText('SSL certificate verification failed')).toBeInTheDocument();
    });

    it('should handle request timeout errors', async () => {
      // Mock timeout error
      mockCronService.getAllJobs = vi.fn().mockRejectedValue(new Error('Request timeout after 30000ms'));
      mockCronService.getDashboardStats = vi.fn().mockRejectedValue(new Error('Request timeout after 30000ms'));

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should show timeout error message
      expect(screen.getByText('Request timeout after 30000ms')).toBeInTheDocument();
    });
  });

  describe('Database and Service Errors', () => {
    it('should handle database connection failures', async () => {
      // Mock database connection error
      mockCronService.getAllJobs = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Database connection failed: Connection refused',
      });

      mockCronService.getDashboardStats = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Database connection failed: Connection refused',
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should show database error message
      expect(screen.getByText('Database connection failed: Connection refused')).toBeInTheDocument();
    });

    it('should handle database query timeout errors', async () => {
      // Mock query timeout
      mockCronService.getAllJobs = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Query timeout: Operation took longer than 30 seconds',
      });

      mockCronService.getDashboardStats = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Query timeout: Operation took longer than 30 seconds',
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should show query timeout error
      expect(screen.getByText('Query timeout: Operation took longer than 30 seconds')).toBeInTheDocument();
    });

    it('should handle database constraint violations', async () => {
      const user = userEvent.setup();
      
      // Setup working initial state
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

      // Mock constraint violation on delete
      mockCronService.deleteJob = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Constraint violation: Cannot delete job with active dependencies',
      });

      // Try to delete job
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      // Should handle constraint violation gracefully
      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);
      
      // Job should still be visible
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });

    it('should handle database deadlock errors', async () => {
      const user = userEvent.setup();
      
      // Setup working initial state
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

      // Mock deadlock error
      mockCronService.toggleJob = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Deadlock detected: Transaction was rolled back',
      });

      // Try to toggle job
      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[0]);

      // Should handle deadlock gracefully
      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);
      
      // Dashboard should remain functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });
  });

  describe('Data Corruption and Validation Errors', () => {
    it('should handle corrupted job data', async () => {
      // Mock corrupted job data
      const corruptedJobs = [
        {
          jobid: null, // Invalid ID
          schedule: 'invalid-cron-expression',
          command: null,
          active: 'not-boolean', // Wrong type
          lastRun: 'invalid-date',
          successRate: 'not-a-number',
        },
        {
          jobid: 2,
          // Missing required fields
          active: true,
        },
      ];

      mockCronService.getAllJobs = vi.fn().mockResolvedValue({
        success: true,
        data: corruptedJobs as any,
        error: null,
      });

      mockCronService.getDashboardStats = vi.fn().mockResolvedValue({
        success: true,
        data: mockStats,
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

      // Should render what it can safely
      await waitFor(() => {
        // Should not crash the application
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });
    });

    it('should handle malformed JSON responses', async () => {
      // Mock malformed response
      mockCronService.getAllJobs = vi.fn().mockRejectedValue(new SyntaxError('Unexpected token in JSON'));
      mockCronService.getDashboardStats = vi.fn().mockRejectedValue(new SyntaxError('Unexpected token in JSON'));

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should show JSON parsing error
      expect(screen.getByText('Unexpected token in JSON')).toBeInTheDocument();
    });

    it('should handle empty or null responses', async () => {
      // Mock empty responses
      mockCronService.getAllJobs = vi.fn().mockResolvedValue({
        success: true,
        data: null,
        error: null,
      });

      mockCronService.getDashboardStats = vi.fn().mockResolvedValue({
        success: true,
        data: null,
        error: null,
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Should handle null data gracefully
      const user = userEvent.setup();
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      // Should not crash
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });
    });

    it('should handle unexpected data types', async () => {
      // Mock unexpected data types
      mockCronService.getAllJobs = vi.fn().mockResolvedValue({
        success: true,
        data: 'this should be an array', // Wrong type
        error: null,
      });

      mockCronService.getDashboardStats = vi.fn().mockResolvedValue({
        success: true,
        data: ['this', 'should', 'be', 'an', 'object'], // Wrong type
        error: null,
      });

      render(<CronNDashboard />, { wrapper });

      // Should handle type mismatch gracefully
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });
    });
  });

  describe('Resource Exhaustion Errors', () => {
    it('should handle memory exhaustion errors', async () => {
      // Mock memory exhaustion
      mockCronService.getAllJobs = vi.fn().mockRejectedValue(new Error('JavaScript heap out of memory'));
      mockCronService.getDashboardStats = vi.fn().mockRejectedValue(new Error('JavaScript heap out of memory'));

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should show memory error
      expect(screen.getByText('JavaScript heap out of memory')).toBeInTheDocument();
    });

    it('should handle server resource exhaustion', async () => {
      const user = userEvent.setup();
      
      // Setup working initial state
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

      // Mock server resource exhaustion
      mockCronService.runJobNow = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Server overloaded: Too many concurrent requests',
      });

      // Try to run job
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      // Should handle server overload gracefully
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
      
      // Dashboard should remain functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });

    it('should handle disk space exhaustion', async () => {
      // Mock disk space error
      mockCronService.getAllJobs = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Disk full: No space left on device',
      });

      mockCronService.getDashboardStats = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Disk full: No space left on device',
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should show disk space error
      expect(screen.getByText('Disk full: No space left on device')).toBeInTheDocument();
    });
  });

  describe('Error Recovery and Resilience', () => {
    it('should recover from transient errors automatically', async () => {
      const user = userEvent.setup();
      
      // Start with error
      mockCronService.getAllJobs = vi.fn()
        .mockRejectedValueOnce(new Error('Transient network error'))
        .mockResolvedValue({
          success: true,
          data: mockJobs,
          error: null,
        });

      mockCronService.getDashboardStats = vi.fn()
        .mockRejectedValueOnce(new Error('Transient network error'))
        .mockResolvedValue({
          success: true,
          data: mockStats,
          error: null,
        });

      render(<CronNDashboard />, { wrapper });

      // Should show error initially
      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Retry should succeed
      const retryButton = screen.getByRole('button', { name: /retry/i });
      await user.click(retryButton);

      // Should recover
      await waitFor(() => {
        expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      });
    });

    it('should handle partial recovery scenarios', async () => {
      const user = userEvent.setup();
      
      // Jobs succeed, stats fail
      mockCronService.getAllJobs = vi.fn().mockResolvedValue({
        success: true,
        data: mockJobs,
        error: null,
      });

      mockCronService.getDashboardStats = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Stats service temporarily unavailable',
      });

      render(<CronNDashboard />, { wrapper });

      // Should show partial error
      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Jobs tab should still work
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // Should be able to perform job operations
      mockCronService.runJobNow = vi.fn().mockResolvedValue({
        success: true,
        data: { success: true, message: 'Job executed successfully', runId: 123 },
        error: null,
      });

      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
    });

    it('should maintain error state consistency across navigation', async () => {
      const user = userEvent.setup();
      
      // Mock persistent error
      mockCronService.getAllJobs = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Persistent service error',
      });

      mockCronService.getDashboardStats = vi.fn().mockResolvedValue({
        success: false,
        data: null,
        error: 'Persistent service error',
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Navigate between tabs
      const settingsTab = screen.getByRole('tab', { name: /Settings/ });
      await user.click(settingsTab);

      await waitFor(() => {
        expect(screen.getByText('Dashboard Settings')).toBeInTheDocument();
      });

      // Navigate back to overview
      const overviewTab = screen.getByRole('tab', { name: /Overview/ });
      await user.click(overviewTab);

      // Should still show error state
      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });
    });

    it('should handle cascading failures gracefully', async () => {
      const user = userEvent.setup();
      
      // Start with working state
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

      // Simulate cascading failures
      mockCronService.runJobNow = vi.fn().mockRejectedValue(new Error('Primary service failed'));
      mockCronService.toggleJob = vi.fn().mockRejectedValue(new Error('Secondary service failed'));
      mockCronService.deleteJob = vi.fn().mockRejectedValue(new Error('Tertiary service failed'));

      // Try multiple operations
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[0]);

      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      // Should handle all failures gracefully
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);
      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);

      // Dashboard should remain stable
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });
  });
});