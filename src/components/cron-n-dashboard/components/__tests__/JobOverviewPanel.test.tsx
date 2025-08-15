import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import JobOverviewPanel from '../JobOverviewPanel';
import { DashboardStats } from '../../types/cronTypes';

describe('JobOverviewPanel', () => {
  const mockStats: DashboardStats = {
    totalJobs: 10,
    activeJobs: 7,
    disabledJobs: 3,
    failedJobs: 2,
    runningJobs: 1,
    lastUpdateTime: new Date('2024-01-01T12:00:00Z'),
  };

  const defaultProps = {
    stats: mockStats,
    loading: false,
    lastCheckTime: new Date('2024-01-01T12:00:00Z'),
    onRefresh: vi.fn(),
    isRefreshing: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render all statistics cards', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      expect(screen.getByText('10')).toBeInTheDocument();
      
      expect(screen.getByText('Active Jobs')).toBeInTheDocument();
      expect(screen.getByText('7')).toBeInTheDocument();
      
      expect(screen.getByText('Disabled Jobs')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
      
      expect(screen.getByText('Failed Jobs')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      
      expect(screen.getByText('Running Jobs')).toBeInTheDocument();
      expect(screen.getByText('1')).toBeInTheDocument();
    });

    it('should display system health status', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      // Should show system health indicator
      expect(screen.getByText(/System Health/i)).toBeInTheDocument();
    });

    it('should show last update time', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      expect(screen.getByText(/Last updated/i)).toBeInTheDocument();
    });

    it('should render refresh button', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      expect(refreshButton).toBeInTheDocument();
    });
  });

  describe('Loading States', () => {
    it('should show loading state when loading is true', () => {
      render(<JobOverviewPanel {...defaultProps} loading={true} />);

      expect(screen.getByText(/Loading/i)).toBeInTheDocument();
    });

    it('should show refreshing state when isRefreshing is true', () => {
      render(<JobOverviewPanel {...defaultProps} isRefreshing={true} />);

      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      expect(refreshButton).toBeDisabled();
    });

    it('should show skeleton cards during loading', () => {
      render(<JobOverviewPanel {...defaultProps} loading={true} />);

      // Should show loading placeholders instead of actual numbers
      expect(screen.queryByText('10')).not.toBeInTheDocument();
      expect(screen.queryByText('7')).not.toBeInTheDocument();
    });
  });

  describe('System Health Calculation', () => {
    it('should show healthy status when most jobs are working', () => {
      const healthyStats = {
        ...mockStats,
        failedJobs: 0,
        runningJobs: 2,
      };

      render(<JobOverviewPanel {...defaultProps} stats={healthyStats} />);

      // Should indicate healthy system
      expect(screen.getByText(/Healthy/i)).toBeInTheDocument();
    });

    it('should show warning status when some jobs are failing', () => {
      const warningStats = {
        ...mockStats,
        failedJobs: 3,
        totalJobs: 10,
      };

      render(<JobOverviewPanel {...defaultProps} stats={warningStats} />);

      // Should indicate warning status
      expect(screen.getByText(/Warning/i)).toBeInTheDocument();
    });

    it('should show critical status when many jobs are failing', () => {
      const criticalStats = {
        ...mockStats,
        failedJobs: 6,
        totalJobs: 10,
      };

      render(<JobOverviewPanel {...defaultProps} stats={criticalStats} />);

      // Should indicate critical status
      expect(screen.getByText(/Critical/i)).toBeInTheDocument();
    });

    it('should show inactive status when no jobs are active', () => {
      const inactiveStats = {
        ...mockStats,
        activeJobs: 0,
        runningJobs: 0,
      };

      render(<JobOverviewPanel {...defaultProps} stats={inactiveStats} />);

      // Should indicate inactive status
      expect(screen.getByText(/Inactive/i)).toBeInTheDocument();
    });
  });

  describe('Interactive Features', () => {
    it('should call onRefresh when refresh button is clicked', async () => {
      const mockOnRefresh = vi.fn();
      render(<JobOverviewPanel {...defaultProps} onRefresh={mockOnRefresh} />);

      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      fireEvent.click(refreshButton);

      expect(mockOnRefresh).toHaveBeenCalledTimes(1);
    });

    it('should disable refresh button during refresh', () => {
      render(<JobOverviewPanel {...defaultProps} isRefreshing={true} />);

      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      expect(refreshButton).toBeDisabled();
    });

    it('should show spinning icon during refresh', () => {
      render(<JobOverviewPanel {...defaultProps} isRefreshing={true} />);

      // Should show spinning refresh icon
      const refreshIcon = screen.getByTestId('refresh-icon');
      expect(refreshIcon).toHaveClass('animate-spin');
    });
  });

  describe('Visual Indicators', () => {
    it('should use appropriate colors for different job states', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      // Active jobs should have green indicator
      const activeCard = screen.getByText('Active Jobs').closest('[data-testid="stat-card"]');
      expect(activeCard).toHaveClass('border-green-500/30');

      // Failed jobs should have red indicator
      const failedCard = screen.getByText('Failed Jobs').closest('[data-testid="stat-card"]');
      expect(failedCard).toHaveClass('border-red-500/30');

      // Running jobs should have blue indicator
      const runningCard = screen.getByText('Running Jobs').closest('[data-testid="stat-card"]');
      expect(runningCard).toHaveClass('border-blue-500/30');
    });

    it('should show pulse animation for running jobs', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      const runningJobsIndicator = screen.getByTestId('running-jobs-indicator');
      expect(runningJobsIndicator).toHaveClass('animate-pulse');
    });

    it('should display progress bar for system health', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      const progressBar = screen.getByTestId('health-progress-bar');
      expect(progressBar).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('should render properly on mobile screens', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      render(<JobOverviewPanel {...defaultProps} />);

      // Should still show all essential information
      expect(screen.getByText('Total Jobs')).toBeInTheDocument();
      expect(screen.getByText('10')).toBeInTheDocument();
    });

    it('should use grid layout for larger screens', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      const container = screen.getByTestId('overview-panel-container');
      expect(container).toHaveClass('grid');
    });
  });

  describe('Time Formatting', () => {
    it('should format last update time correctly', () => {
      const recentTime = new Date(Date.now() - 60000); // 1 minute ago
      render(<JobOverviewPanel {...defaultProps} lastCheckTime={recentTime} />);

      expect(screen.getByText(/1m ago/i)).toBeInTheDocument();
    });

    it('should show relative time for recent updates', () => {
      const veryRecentTime = new Date(Date.now() - 30000); // 30 seconds ago
      render(<JobOverviewPanel {...defaultProps} lastCheckTime={veryRecentTime} />);

      expect(screen.getByText(/30s ago/i)).toBeInTheDocument();
    });

    it('should show absolute time for older updates', () => {
      const oldTime = new Date(Date.now() - 3600000); // 1 hour ago
      render(<JobOverviewPanel {...defaultProps} lastCheckTime={oldTime} />);

      expect(screen.getByText(/1h ago/i)).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should handle missing stats gracefully', () => {
      render(<JobOverviewPanel {...defaultProps} stats={null} />);

      // Should show default values or loading state
      expect(screen.getByText('0')).toBeInTheDocument();
    });

    it('should handle undefined lastCheckTime', () => {
      render(<JobOverviewPanel {...defaultProps} lastCheckTime={undefined} />);

      // Should not crash and show appropriate fallback
      expect(screen.getByText(/Never updated/i)).toBeInTheDocument();
    });

    it('should handle refresh errors gracefully', async () => {
      const mockOnRefresh = vi.fn().mockRejectedValue(new Error('Refresh failed'));
      render(<JobOverviewPanel {...defaultProps} onRefresh={mockOnRefresh} />);

      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      fireEvent.click(refreshButton);

      // Should not crash the component
      await waitFor(() => {
        expect(refreshButton).not.toBeDisabled();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      expect(screen.getByLabelText(/Total jobs count/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Active jobs count/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Failed jobs count/i)).toBeInTheDocument();
    });

    it('should support keyboard navigation', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      const refreshButton = screen.getByRole('button', { name: /refresh/i });
      refreshButton.focus();
      expect(refreshButton).toHaveFocus();
    });

    it('should have proper heading structure', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
    });

    it('should provide screen reader friendly content', () => {
      render(<JobOverviewPanel {...defaultProps} />);

      expect(screen.getByText(/System health: /i)).toBeInTheDocument();
      expect(screen.getByText(/Last updated: /i)).toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    it('should not re-render unnecessarily', () => {
      const renderSpy = vi.fn();
      const TestComponent = (props: any) => {
        renderSpy();
        return <JobOverviewPanel {...props} />;
      };

      const { rerender } = render(<TestComponent {...defaultProps} />);

      expect(renderSpy).toHaveBeenCalledTimes(1);

      // Re-render with same props
      rerender(<TestComponent {...defaultProps} />);

      // Should not trigger additional renders due to memoization
      expect(renderSpy).toHaveBeenCalledTimes(1);
    });

    it('should handle rapid refresh clicks gracefully', async () => {
      const mockOnRefresh = vi.fn();
      render(<JobOverviewPanel {...defaultProps} onRefresh={mockOnRefresh} />);

      const refreshButton = screen.getByRole('button', { name: /refresh/i });

      // Rapid clicks
      fireEvent.click(refreshButton);
      fireEvent.click(refreshButton);
      fireEvent.click(refreshButton);

      // Should handle all clicks without issues
      expect(mockOnRefresh).toHaveBeenCalledTimes(3);
    });
  });

  describe('Real-time Updates', () => {
    it('should update display when stats change', () => {
      const { rerender } = render(<JobOverviewPanel {...defaultProps} />);

      expect(screen.getByText('10')).toBeInTheDocument();

      const updatedStats = { ...mockStats, totalJobs: 15 };
      rerender(<JobOverviewPanel {...defaultProps} stats={updatedStats} />);

      expect(screen.getByText('15')).toBeInTheDocument();
    });

    it('should show updated timestamp when lastCheckTime changes', () => {
      const { rerender } = render(<JobOverviewPanel {...defaultProps} />);

      const newTime = new Date(Date.now() - 30000); // 30 seconds ago
      rerender(<JobOverviewPanel {...defaultProps} lastCheckTime={newTime} />);

      expect(screen.getByText(/30s ago/i)).toBeInTheDocument();
    });

    it('should animate changes in job counts', () => {
      const { rerender } = render(<JobOverviewPanel {...defaultProps} />);

      const updatedStats = { ...mockStats, runningJobs: 3 };
      rerender(<JobOverviewPanel {...defaultProps} stats={updatedStats} />);

      // Should show animation class for changed values
      const runningJobsCard = screen.getByText('3').closest('[data-testid="stat-card"]');
      expect(runningJobsCard).toHaveClass('animate-pulse');
    });
  });
});