import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import CronNDashboard from '../CronNDashboard';
import CronService from '../services/cronService';

// Mock dependencies
vi.mock('../services/cronService');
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

describe('CronNDashboard Authentication & Authorization Integration Tests', () => {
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

  describe('Owner Authentication Flows', () => {
    it('should verify owner access on initial dashboard load', async () => {
      // Mock owner access
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'owner-user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: true, loading: false }),
      }));

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Should load dashboard data for owner
      expect(mockCronService.getAllJobs).toHaveBeenCalled();
      expect(mockCronService.getDashboardStats).toHaveBeenCalled();

      // Should show full dashboard functionality
      expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      expect(screen.getByText('System Active')).toBeInTheDocument();
    });

    it('should handle non-owner access appropriately', async () => {
      // Mock non-owner access
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'regular-user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: false, loading: false }),
      }));

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Should still render dashboard but potentially with limited functionality
      // The actual access control is handled at the service layer
      expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
    });

    it('should handle authentication loading states', async () => {
      // Mock loading state
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: null }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: false, loading: true }),
      }));

      render(<CronNDashboard />, { wrapper });

      // Should handle loading state gracefully
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });
    });

    it('should handle unauthenticated users', async () => {
      // Mock unauthenticated state
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: null }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: false, loading: false }),
      }));

      render(<CronNDashboard />, { wrapper });

      // Should still render but with appropriate restrictions
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });
    });
  });

  describe('Authorization for Critical Operations', () => {
    beforeEach(() => {
      // Setup owner access for operation tests
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'owner-user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: true, loading: false }),
      }));
    });

    it('should authorize job deletion for owners', async () => {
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

      // Should be able to delete jobs as owner
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);
    });

    it('should authorize job execution for owners', async () => {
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

      // Should be able to execute jobs as owner
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
    });

    it('should authorize job status changes for owners', async () => {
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

      // Should be able to toggle job status as owner
      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[0]);

      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);
    });

    it('should handle permission errors from service layer', async () => {
      const user = userEvent.setup();
      
      // Mock permission error from service
      mockCronService.deleteJob.mockResolvedValue({
        success: false,
        data: null,
        error: 'Insufficient permissions: Owner access required',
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

  describe('Session Management and State Changes', () => {
    it('should handle authentication state changes during active session', async () => {
      const user = userEvent.setup();
      
      // Start with authenticated owner
      const mockUseAuth = vi.fn(() => ({ user: { id: 'owner-user-id' } }));
      const mockUseOwnerAccess = vi.fn(() => ({ isOwner: true, loading: false }));
      
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: mockUseAuth,
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: mockUseOwnerAccess,
      }));

      const { rerender } = render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs and perform operations
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      await waitFor(() => {
        expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      });

      // Simulate user logout during session
      mockUseAuth.mockReturnValue({ user: null });
      mockUseOwnerAccess.mockReturnValue({ isOwner: false, loading: false });

      rerender(<CronNDashboard />);

      // Should handle auth state change gracefully
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Try to perform operation after auth change
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      // Operation should still be attempted (service layer handles auth)
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
    });

    it('should handle owner access revocation during session', async () => {
      const user = userEvent.setup();
      
      // Start with owner access
      const mockUseOwnerAccess = vi.fn(() => ({ isOwner: true, loading: false }));
      
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: mockUseOwnerAccess,
      }));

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

      // Simulate owner access revocation
      mockUseOwnerAccess.mockReturnValue({ isOwner: false, loading: false });

      rerender(<CronNDashboard />);

      // Should handle access revocation gracefully
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Dashboard should still be accessible but operations may be restricted
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });

    it('should handle authentication errors during operations', async () => {
      const user = userEvent.setup();
      
      // Mock authenticated state
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'owner-user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: true, loading: false }),
      }));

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

      // Mock authentication error during operation
      mockCronService.runJobNow.mockResolvedValue({
        success: false,
        data: null,
        error: 'Authentication token expired. Please log in again.',
      });

      // Try to run job
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      // Should handle auth error gracefully
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
      
      // Dashboard should remain stable
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });

    it('should handle session timeout scenarios', async () => {
      const user = userEvent.setup();
      
      // Mock authenticated state
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'owner-user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: true, loading: false }),
      }));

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

      // Mock session timeout error
      mockCronService.getAllJobs.mockResolvedValue({
        success: false,
        data: null,
        error: 'Session expired. Please refresh the page and log in again.',
      });

      // Trigger refresh that would encounter session timeout
      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      await user.click(refreshButton);

      // Should handle session timeout gracefully
      await waitFor(() => {
        expect(screen.getByText('Error Loading Data')).toBeInTheDocument();
      });

      // Should show appropriate error message
      expect(screen.getByText('Session expired. Please refresh the page and log in again.')).toBeInTheDocument();
    });
  });

  describe('Security Edge Cases', () => {
    it('should handle malicious input sanitization', async () => {
      const user = userEvent.setup();
      
      // Mock owner access
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'owner-user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: true, loading: false }),
      }));

      // Mock job with potentially malicious content
      const maliciousJob = {
        jobid: 1,
        schedule: '0 0 * * *',
        command: '<script>alert("xss")</script>',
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
      };

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: [maliciousJob],
        error: null,
      });

      render(<CronNDashboard />, { wrapper });

      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Navigate to Jobs tab
      const jobsTab = screen.getByRole('tab', { name: /Jobs/ });
      await user.click(jobsTab);

      // Should display content safely (React automatically escapes)
      await waitFor(() => {
        expect(screen.getByText('<script>alert("xss")</script>')).toBeInTheDocument();
      });

      // Should not execute malicious script
      expect(window.alert).not.toHaveBeenCalled();
    });

    it('should handle CSRF protection scenarios', async () => {
      const user = userEvent.setup();
      
      // Mock owner access
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'owner-user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: true, loading: false }),
      }));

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

      // Mock CSRF error
      mockCronService.deleteJob.mockResolvedValue({
        success: false,
        data: null,
        error: 'CSRF token validation failed. Please refresh and try again.',
      });

      // Try to delete job
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      // Should handle CSRF error gracefully
      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);
      
      // Dashboard should remain functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });

    it('should handle rate limiting scenarios', async () => {
      const user = userEvent.setup();
      
      // Mock owner access
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'owner-user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: true, loading: false }),
      }));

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

      // Mock rate limiting error
      mockCronService.runJobNow.mockResolvedValue({
        success: false,
        data: null,
        error: 'Rate limit exceeded. Please wait before trying again.',
      });

      // Try to run job multiple times rapidly
      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);
      await user.click(runButtons[0]);
      await user.click(runButtons[0]);

      // Should handle rate limiting gracefully
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
      
      // Dashboard should remain functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });

    it('should handle privilege escalation attempts', async () => {
      const user = userEvent.setup();
      
      // Mock non-owner trying to access owner functions
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'regular-user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: false, loading: false }),
      }));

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

      // Mock privilege escalation error
      mockCronService.deleteJob.mockResolvedValue({
        success: false,
        data: null,
        error: 'Access denied: Owner privileges required for this operation.',
      });

      // Try to perform privileged operation
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      // Should handle privilege escalation attempt gracefully
      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);
      
      // Dashboard should remain functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });
  });

  describe('Multi-User Scenarios', () => {
    it('should handle concurrent owner sessions', async () => {
      const user = userEvent.setup();
      
      // Mock owner access
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'owner-user-id-1' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: () => ({ isOwner: true, loading: false }),
      }));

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

      // Mock concurrent modification by another owner
      mockCronService.toggleJob.mockResolvedValue({
        success: false,
        data: null,
        error: 'Job was modified by another owner session. Please refresh and try again.',
      });

      // Try to toggle job
      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[0]);

      // Should handle concurrent owner sessions gracefully
      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);
      
      // Dashboard should remain functional
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
    });

    it('should handle user role changes during session', async () => {
      const user = userEvent.setup();
      
      // Start with regular user
      const mockUseOwnerAccess = vi.fn(() => ({ isOwner: false, loading: false }));
      
      vi.mock('@/hooks/useAuth', () => ({
        useAuth: () => ({ user: { id: 'user-id' } }),
      }));
      
      vi.mock('@/hooks/useOwnerAccess', () => ({
        useOwnerAccess: mockUseOwnerAccess,
      }));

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

      // Simulate user being granted owner access
      mockUseOwnerAccess.mockReturnValue({ isOwner: true, loading: false });

      rerender(<CronNDashboard />);

      // Should handle role elevation gracefully
      await waitFor(() => {
        expect(screen.getByText('Cron_N Dashboard')).toBeInTheDocument();
      });

      // Should now be able to perform owner operations
      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);
    });
  });
});