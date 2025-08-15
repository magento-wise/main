import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { useCronJobs } from '../useCronJobs';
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

describe('useCronJobs', () => {
  const mockCronService = CronService.getInstance() as any;
  let wrapper: ReturnType<typeof createWrapper>;

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = createWrapper();
    
    // Setup default mocks
    mockCronService.getAllJobs = vi.fn();
    mockCronService.getDashboardStats = vi.fn();
    mockCronService.getJobHistory = vi.fn();
    mockCronService.toggleJob = vi.fn();
    mockCronService.deleteJob = vi.fn();
    mockCronService.duplicateJob = vi.fn();
    mockCronService.runJobNow = vi.fn();
    mockCronService.getLastCheckTime = vi.fn(() => new Date());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const mockJobs = [
    {
      jobid: 1,
      schedule: '0 0 * * *',
      command: 'SELECT 1',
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
      command: 'SELECT 2',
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
      command: 'SELECT 3',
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
    lastUpdateTime: new Date(),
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
      errorCode: 'EXECUTION_FAILED',
    },
  ];

  describe('Initial State and Data Loading', () => {
    it('should initialize with correct default state', async () => {
      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: [],
        error: null,
      });
      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: mockStats,
        error: null,
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      expect(result.current.jobs).toEqual([]);
      expect(result.current.searchFilterState).toEqual({
        searchTerm: '',
        statusFilter: 'all',
        sortBy: 'id',
        sortOrder: 'asc',
      });
      expect(result.current.selectedJob).toBe(null);
    });

    it('should load jobs and stats on mount', async () => {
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

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      expect(result.current.jobs).toHaveLength(3);
      expect(result.current.stats).toEqual(mockStats);
      expect(mockCronService.getAllJobs).toHaveBeenCalled();
      expect(mockCronService.getDashboardStats).toHaveBeenCalled();
    });

    it('should handle loading errors gracefully', async () => {
      const errorMessage = 'Failed to load jobs';
      mockCronService.getAllJobs.mockResolvedValue({
        success: false,
        data: null,
        error: errorMessage,
      });
      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: mockStats,
        error: null,
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      expect(result.current.jobsError).toBeTruthy();
      expect(result.current.jobs).toEqual([]);
    });

    it('should update lastCheckTime after successful data load', async () => {
      const mockTime = new Date('2024-01-01T12:00:00Z');
      mockCronService.getLastCheckTime.mockReturnValue(mockTime);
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

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      expect(result.current.lastCheckTime).toEqual(mockTime);
    });
  });

  describe('Search and Filtering', () => {
    beforeEach(() => {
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
    });

    it('should filter jobs by search term', async () => {
      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      act(() => {
        result.current.handleSearchChange('SELECT 1');
      });

      // The filtering happens in the query, so we need to wait for refetch
      await waitFor(() => {
        expect(result.current.searchFilterState.searchTerm).toBe('SELECT 1');
      });
    });

    it('should filter jobs by status', async () => {
      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      act(() => {
        result.current.handleStatusFilterChange('active');
      });

      await waitFor(() => {
        expect(result.current.searchFilterState.statusFilter).toBe('active');
      });
    });

    it('should update sort parameters', async () => {
      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      act(() => {
        result.current.handleSortChange('lastRun', 'desc');
      });

      await waitFor(() => {
        expect(result.current.searchFilterState.sortBy).toBe('lastRun');
        expect(result.current.searchFilterState.sortOrder).toBe('desc');
      });
    });

    it('should combine multiple filters', async () => {
      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      act(() => {
        result.current.handleSearchChange('SELECT');
        result.current.handleStatusFilterChange('active');
        result.current.handleSortChange('successRate', 'desc');
      });

      await waitFor(() => {
        expect(result.current.searchFilterState).toEqual({
          searchTerm: 'SELECT',
          statusFilter: 'active',
          sortBy: 'successRate',
          sortOrder: 'desc',
        });
      });
    });
  });

  describe('Job Selection and History', () => {
    beforeEach(() => {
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
      mockCronService.getJobHistory.mockResolvedValue({
        success: true,
        data: mockRuns,
        error: null,
      });
    });

    it('should select job and load its history', async () => {
      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      act(() => {
        result.current.handleJobSelect(mockJobs[0]);
      });

      expect(result.current.selectedJob).toEqual(mockJobs[0]);

      await waitFor(() => {
        expect(result.current.historyLoading).toBe(false);
      });

      expect(mockCronService.getJobHistory).toHaveBeenCalledWith(1);
      expect(result.current.jobHistory).toEqual(mockRuns);
    });

    it('should clear history when no job is selected', async () => {
      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      // First select a job
      act(() => {
        result.current.handleJobSelect(mockJobs[0]);
      });

      await waitFor(() => {
        expect(result.current.selectedJob).toEqual(mockJobs[0]);
      });

      // Then clear selection
      act(() => {
        result.current.handleJobSelect(null as any);
      });

      expect(result.current.selectedJob).toBe(null);
    });

    it('should handle history loading errors', async () => {
      mockCronService.getJobHistory.mockResolvedValue({
        success: false,
        data: null,
        error: 'Failed to load history',
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      act(() => {
        result.current.handleJobSelect(mockJobs[0]);
      });

      await waitFor(() => {
        expect(result.current.historyError).toBeTruthy();
      });
    });
  });

  describe('Job Operations', () => {
    beforeEach(() => {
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
    });

    it('should toggle job status successfully', async () => {
      mockCronService.toggleJob.mockResolvedValue({
        success: true,
        data: true,
        error: null,
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      await act(async () => {
        await result.current.handleToggleJob(1, false);
      });

      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);
      expect(result.current.isToggling).toBe(false);
    });

    it('should handle toggle job errors', async () => {
      mockCronService.toggleJob.mockResolvedValue({
        success: false,
        data: null,
        error: 'Failed to toggle job',
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      await act(async () => {
        await result.current.handleToggleJob(1, false);
      });

      expect(result.current.isToggling).toBe(false);
    });

    it('should delete job successfully', async () => {
      mockCronService.deleteJob.mockResolvedValue({
        success: true,
        data: true,
        error: null,
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      await act(async () => {
        await result.current.handleDeleteJob(1);
      });

      expect(mockCronService.deleteJob).toHaveBeenCalledWith(1);
      expect(result.current.isDeleting).toBe(false);
    });

    it('should duplicate job successfully', async () => {
      const duplicatedJob = { ...mockJobs[0], jobid: 4, command: 'SELECT 1_copy' };
      mockCronService.duplicateJob.mockResolvedValue({
        success: true,
        data: duplicatedJob,
        error: null,
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      await act(async () => {
        await result.current.handleDuplicateJob(1);
      });

      expect(mockCronService.duplicateJob).toHaveBeenCalledWith(1);
      expect(result.current.isDuplicating).toBe(false);
    });

    it('should run job manually', async () => {
      mockCronService.runJobNow.mockResolvedValue({
        success: true,
        data: { success: true, message: 'Job executed successfully', runId: 123 },
        error: null,
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      await act(async () => {
        await result.current.handleRunJob(1);
      });

      expect(mockCronService.runJobNow).toHaveBeenCalledWith(1);
      expect(result.current.isRunning).toBe(false);
    });

    it('should handle concurrent operations', async () => {
      mockCronService.toggleJob.mockResolvedValue({
        success: true,
        data: true,
        error: null,
      });
      mockCronService.runJobNow.mockResolvedValue({
        success: true,
        data: { success: true, message: 'Job executed successfully' },
        error: null,
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      // Execute multiple operations concurrently
      await act(async () => {
        await Promise.all([
          result.current.handleToggleJob(1, false),
          result.current.handleRunJob(2),
        ]);
      });

      expect(mockCronService.toggleJob).toHaveBeenCalledWith(1, false);
      expect(mockCronService.runJobNow).toHaveBeenCalledWith(2);
    });
  });

  describe('Real-time Updates and Auto-refresh', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should auto-refresh data at regular intervals', async () => {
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

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      // Clear initial calls
      vi.clearAllMocks();

      // Fast-forward time to trigger auto-refresh
      act(() => {
        vi.advanceTimersByTime(30000); // 30 seconds
      });

      // Should trigger refetch
      await waitFor(() => {
        expect(mockCronService.getAllJobs).toHaveBeenCalled();
      });
    });

    it('should refresh selected job history during auto-refresh', async () => {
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
      mockCronService.getJobHistory.mockResolvedValue({
        success: true,
        data: mockRuns,
        error: null,
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      // Select a job
      act(() => {
        result.current.handleJobSelect(mockJobs[0]);
      });

      await waitFor(() => {
        expect(result.current.selectedJob).toEqual(mockJobs[0]);
      });

      // Clear mocks
      vi.clearAllMocks();

      // Fast-forward time
      act(() => {
        vi.advanceTimersByTime(30000);
      });

      await waitFor(() => {
        expect(mockCronService.getJobHistory).toHaveBeenCalledWith(1);
      });
    });

    it('should cleanup intervals on unmount', async () => {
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

      const { unmount } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        // Wait for initial load
      });

      unmount();

      // Clear mocks and advance time
      vi.clearAllMocks();
      act(() => {
        vi.advanceTimersByTime(30000);
      });

      // Should not call service after unmount
      expect(mockCronService.getAllJobs).not.toHaveBeenCalled();
    });
  });

  describe('Manual Refresh Operations', () => {
    beforeEach(() => {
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
      mockCronService.getJobHistory.mockResolvedValue({
        success: true,
        data: mockRuns,
        error: null,
      });
    });

    it('should refresh data manually', async () => {
      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      // Clear initial calls
      vi.clearAllMocks();

      await act(async () => {
        await result.current.refreshData();
      });

      expect(mockCronService.getAllJobs).toHaveBeenCalled();
    });

    it('should provide refresh with feedback', async () => {
      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      await act(async () => {
        await result.current.refreshWithFeedback();
      });

      // Should update lastCheckTime
      expect(result.current.lastCheckTime).toBeInstanceOf(Date);
    });

    it('should handle refresh errors gracefully', async () => {
      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      // Mock error on refresh
      mockCronService.getAllJobs.mockResolvedValueOnce({
        success: false,
        data: null,
        error: 'Refresh failed',
      });

      await act(async () => {
        await result.current.refreshData();
      });

      // Should handle error without crashing
      expect(result.current.jobsError).toBeTruthy();
    });
  });

  describe('Performance and Memory Management', () => {
    it('should handle large datasets efficiently', async () => {
      // Create a large dataset
      const largeJobList = Array.from({ length: 1000 }, (_, i) => ({
        ...mockJobs[0],
        jobid: i + 1,
        command: `SELECT ${i + 1}`,
      }));

      mockCronService.getAllJobs.mockResolvedValue({
        success: true,
        data: largeJobList,
        error: null,
      });
      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: { ...mockStats, totalJobs: 1000 },
        error: null,
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      expect(result.current.jobs).toHaveLength(1000);
      expect(result.current.stats?.totalJobs).toBe(1000);
    });

    it('should debounce rapid filter changes', async () => {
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

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      // Clear initial calls
      vi.clearAllMocks();

      // Rapid filter changes
      act(() => {
        result.current.handleSearchChange('S');
        result.current.handleSearchChange('SE');
        result.current.handleSearchChange('SEL');
        result.current.handleSearchChange('SELECT');
      });

      // Only the last search should be applied
      expect(result.current.searchFilterState.searchTerm).toBe('SELECT');
    });

    it('should maintain stable references for callbacks', async () => {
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

      const { result, rerender } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      const initialCallbacks = {
        handleSearchChange: result.current.handleSearchChange,
        handleStatusFilterChange: result.current.handleStatusFilterChange,
        handleSortChange: result.current.handleSortChange,
        handleJobSelect: result.current.handleJobSelect,
      };

      // Rerender
      rerender();

      // Callbacks should remain stable
      expect(result.current.handleSearchChange).toBe(initialCallbacks.handleSearchChange);
      expect(result.current.handleStatusFilterChange).toBe(initialCallbacks.handleStatusFilterChange);
      expect(result.current.handleSortChange).toBe(initialCallbacks.handleSortChange);
      expect(result.current.handleJobSelect).toBe(initialCallbacks.handleJobSelect);
    });
  });

  describe('Error Recovery and Resilience', () => {
    it('should recover from temporary network errors', async () => {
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

      mockCronService.getDashboardStats.mockResolvedValue({
        success: true,
        data: mockStats,
        error: null,
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsError).toBeTruthy();
      });

      // Manual refresh should recover
      await act(async () => {
        await result.current.refreshData();
      });

      await waitFor(() => {
        expect(result.current.jobs).toHaveLength(3);
        expect(result.current.jobsError).toBeFalsy();
      });
    });

    it('should handle partial operation failures', async () => {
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

      // Toggle succeeds, but run fails
      mockCronService.toggleJob.mockResolvedValue({
        success: true,
        data: true,
        error: null,
      });
      mockCronService.runJobNow.mockResolvedValue({
        success: false,
        data: null,
        error: 'Execution failed',
      });

      const { result } = renderHook(() => useCronJobs(), { wrapper });

      await waitFor(() => {
        expect(result.current.jobsLoading).toBe(false);
      });

      // Both operations should complete independently
      await act(async () => {
        await Promise.allSettled([
          result.current.handleToggleJob(1, false),
          result.current.handleRunJob(2),
        ]);
      });

      expect(mockCronService.toggleJob).toHaveBeenCalled();
      expect(mockCronService.runJobNow).toHaveBeenCalled();
    });
  });
});