import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import JobManagementTable from '../JobManagementTable';
import { CronJob } from '../../types/cronTypes';

describe('JobManagementTable', () => {
  const mockJobs: CronJob[] = [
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
      command: 'SELECT 2',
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
      command: 'SELECT 3',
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

  const defaultProps = {
    jobs: mockJobs,
    loading: false,
    onToggleJob: vi.fn(),
    onEditSchedule: vi.fn(),
    onDeleteJob: vi.fn(),
    onDuplicateJob: vi.fn(),
    onInspectJob: vi.fn(),
    onRunNow: vi.fn(),
    isToggling: false,
    isDeleting: false,
    isDuplicating: false,
    isRunning: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render table with all jobs', () => {
      render(<JobManagementTable {...defaultProps} />);

      expect(screen.getByRole('table')).toBeInTheDocument();
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      expect(screen.getByText('SELECT 2')).toBeInTheDocument();
      expect(screen.getByText('SELECT 3')).toBeInTheDocument();
    });

    it('should display job details correctly', () => {
      render(<JobManagementTable {...defaultProps} />);

      // Check job ID
      expect(screen.getByText('#1')).toBeInTheDocument();
      expect(screen.getByText('#2')).toBeInTheDocument();
      expect(screen.getByText('#3')).toBeInTheDocument();

      // Check schedules
      expect(screen.getByText('0 0 * * *')).toBeInTheDocument();
      expect(screen.getByText('*/15 * * * *')).toBeInTheDocument();
      expect(screen.getByText('0 2 * * 0')).toBeInTheDocument();

      // Check commands
      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      expect(screen.getByText('SELECT 2')).toBeInTheDocument();
      expect(screen.getByText('SELECT 3')).toBeInTheDocument();
    });

    it('should show job status indicators', () => {
      render(<JobManagementTable {...defaultProps} />);

      // Active jobs should show green indicator
      const activeIndicators = screen.getAllByText('Active');
      expect(activeIndicators).toHaveLength(2);

      // Disabled jobs should show red indicator
      expect(screen.getByText('Disabled')).toBeInTheDocument();
    });

    it('should display success rates', () => {
      render(<JobManagementTable {...defaultProps} />);

      expect(screen.getByText('95.5%')).toBeInTheDocument();
      expect(screen.getByText('75.0%')).toBeInTheDocument();
      expect(screen.getByText('60.0%')).toBeInTheDocument();
    });

    it('should show running status for active jobs', () => {
      render(<JobManagementTable {...defaultProps} />);

      expect(screen.getByText('Running')).toBeInTheDocument();
    });
  });

  describe('Loading States', () => {
    it('should show loading skeleton when loading is true', () => {
      render(<JobManagementTable {...defaultProps} loading={true} />);

      expect(screen.getByText(/Loading jobs/i)).toBeInTheDocument();
    });

    it('should show empty state when no jobs', () => {
      render(<JobManagementTable {...defaultProps} jobs={[]} />);

      expect(screen.getByText(/No cron jobs found/i)).toBeInTheDocument();
    });

    it('should disable actions during operations', () => {
      render(<JobManagementTable {...defaultProps} isToggling={true} />);

      const toggleButtons = screen.getAllByRole('switch');
      toggleButtons.forEach(button => {
        expect(button).toBeDisabled();
      });
    });
  });

  describe('Job Actions', () => {
    it('should call onToggleJob when toggle switch is clicked', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const toggleSwitches = screen.getAllByRole('switch');
      await user.click(toggleSwitches[0]);

      expect(defaultProps.onToggleJob).toHaveBeenCalledWith(1, false);
    });

    it('should call onRunNow when run button is clicked', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const runButtons = screen.getAllByRole('button', { name: /run now/i });
      await user.click(runButtons[0]);

      expect(defaultProps.onRunNow).toHaveBeenCalledWith(1);
    });

    it('should call onInspectJob when inspect button is clicked', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const inspectButtons = screen.getAllByRole('button', { name: /inspect/i });
      await user.click(inspectButtons[0]);

      expect(defaultProps.onInspectJob).toHaveBeenCalledWith(mockJobs[0]);
    });

    it('should call onDuplicateJob when duplicate button is clicked', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const duplicateButtons = screen.getAllByRole('button', { name: /duplicate/i });
      await user.click(duplicateButtons[0]);

      expect(defaultProps.onDuplicateJob).toHaveBeenCalledWith(1);
    });

    it('should call onDeleteJob when delete button is clicked', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await user.click(deleteButtons[0]);

      expect(defaultProps.onDeleteJob).toHaveBeenCalledWith(1);
    });
  });

  describe('Schedule Editing', () => {
    it('should enable inline schedule editing', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const scheduleCell = screen.getByText('0 0 * * *');
      await user.dblClick(scheduleCell);

      // Should show input field for editing
      const input = screen.getByDisplayValue('0 0 * * *');
      expect(input).toBeInTheDocument();
    });

    it('should call onEditSchedule when schedule is saved', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const scheduleCell = screen.getByText('0 0 * * *');
      await user.dblClick(scheduleCell);

      const input = screen.getByDisplayValue('0 0 * * *');
      await user.clear(input);
      await user.type(input, '0 2 * * *');
      await user.keyboard('{Enter}');

      expect(defaultProps.onEditSchedule).toHaveBeenCalledWith(1, '0 2 * * *');
    });

    it('should validate cron expression during editing', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const scheduleCell = screen.getByText('0 0 * * *');
      await user.dblClick(scheduleCell);

      const input = screen.getByDisplayValue('0 0 * * *');
      await user.clear(input);
      await user.type(input, 'invalid cron');
      await user.keyboard('{Enter}');

      // Should show validation error
      expect(screen.getByText(/Invalid cron expression/i)).toBeInTheDocument();
      expect(defaultProps.onEditSchedule).not.toHaveBeenCalled();
    });

    it('should cancel editing on Escape key', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const scheduleCell = screen.getByText('0 0 * * *');
      await user.dblClick(scheduleCell);

      const input = screen.getByDisplayValue('0 0 * * *');
      await user.clear(input);
      await user.type(input, '0 2 * * *');
      await user.keyboard('{Escape}');

      // Should revert to original value
      expect(screen.getByText('0 0 * * *')).toBeInTheDocument();
      expect(defaultProps.onEditSchedule).not.toHaveBeenCalled();
    });
  });

  describe('Sorting and Filtering', () => {
    it('should show sortable column headers', () => {
      render(<JobManagementTable {...defaultProps} />);

      expect(screen.getByRole('columnheader', { name: /job id/i })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /schedule/i })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /command/i })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /status/i })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /last run/i })).toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: /success rate/i })).toBeInTheDocument();
    });

    it('should indicate current sort column', () => {
      render(<JobManagementTable {...defaultProps} />);

      // Should show sort indicator on default column
      const sortedColumn = screen.getByRole('columnheader', { name: /job id/i });
      expect(sortedColumn).toHaveAttribute('aria-sort', 'ascending');
    });

    it('should handle column header clicks for sorting', async () => {
      const user = userEvent.setup();
      const mockOnSort = vi.fn();
      render(<JobManagementTable {...defaultProps} onSort={mockOnSort} />);

      const scheduleHeader = screen.getByRole('columnheader', { name: /schedule/i });
      await user.click(scheduleHeader);

      expect(mockOnSort).toHaveBeenCalledWith('schedule', 'asc');
    });
  });

  describe('Responsive Design', () => {
    it('should show horizontal scroll on small screens', () => {
      // Mock small viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      render(<JobManagementTable {...defaultProps} />);

      const tableContainer = screen.getByTestId('table-container');
      expect(tableContainer).toHaveClass('overflow-x-auto');
    });

    it('should hide less important columns on mobile', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      render(<JobManagementTable {...defaultProps} />);

      // Success rate column should be hidden on mobile
      expect(screen.queryByRole('columnheader', { name: /success rate/i })).not.toBeInTheDocument();
    });

    it('should stack action buttons on small screens', () => {
      render(<JobManagementTable {...defaultProps} />);

      const actionCells = screen.getAllByTestId('action-cell');
      actionCells.forEach(cell => {
        expect(cell).toHaveClass('flex-col', 'sm:flex-row');
      });
    });
  });

  describe('Visual Indicators', () => {
    it('should use appropriate colors for job status', () => {
      render(<JobManagementTable {...defaultProps} />);

      // Active jobs should have green indicators
      const activeRows = screen.getAllByTestId('job-row-active');
      activeRows.forEach(row => {
        expect(row).toHaveClass('border-l-green-500');
      });

      // Disabled jobs should have red indicators
      const disabledRow = screen.getByTestId('job-row-disabled');
      expect(disabledRow).toHaveClass('border-l-red-500');
    });

    it('should show running animation for active jobs', () => {
      render(<JobManagementTable {...defaultProps} />);

      const runningIndicator = screen.getByTestId('running-indicator-2');
      expect(runningIndicator).toHaveClass('animate-pulse');
    });

    it('should highlight rows on hover', () => {
      render(<JobManagementTable {...defaultProps} />);

      const rows = screen.getAllByTestId(/job-row/);
      rows.forEach(row => {
        expect(row).toHaveClass('hover:bg-white/5');
      });
    });

    it('should show success rate with appropriate colors', () => {
      render(<JobManagementTable {...defaultProps} />);

      // High success rate should be green
      const highSuccessRate = screen.getByText('95.5%');
      expect(highSuccessRate).toHaveClass('text-green-400');

      // Medium success rate should be yellow
      const mediumSuccessRate = screen.getByText('75.0%');
      expect(mediumSuccessRate).toHaveClass('text-yellow-400');

      // Low success rate should be red
      const lowSuccessRate = screen.getByText('60.0%');
      expect(lowSuccessRate).toHaveClass('text-red-400');
    });
  });

  describe('Accessibility', () => {
    it('should have proper table structure', () => {
      render(<JobManagementTable {...defaultProps} />);

      expect(screen.getByRole('table')).toBeInTheDocument();
      expect(screen.getAllByRole('columnheader')).toHaveLength(7);
      expect(screen.getAllByRole('row')).toHaveLength(4); // 1 header + 3 data rows
    });

    it('should have accessible action buttons', () => {
      render(<JobManagementTable {...defaultProps} />);

      // All action buttons should have proper labels
      expect(screen.getAllByLabelText(/Toggle job \d+ status/)).toHaveLength(3);
      expect(screen.getAllByLabelText(/Run job \d+ now/)).toHaveLength(3);
      expect(screen.getAllByLabelText(/Inspect job \d+/)).toHaveLength(3);
      expect(screen.getAllByLabelText(/Duplicate job \d+/)).toHaveLength(3);
      expect(screen.getAllByLabelText(/Delete job \d+/)).toHaveLength(3);
    });

    it('should support keyboard navigation', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const firstToggle = screen.getAllByRole('switch')[0];
      await user.tab();
      expect(firstToggle).toHaveFocus();

      await user.tab();
      const firstRunButton = screen.getAllByRole('button', { name: /run now/i })[0];
      expect(firstRunButton).toHaveFocus();
    });

    it('should announce loading state to screen readers', () => {
      render(<JobManagementTable {...defaultProps} loading={true} />);

      expect(screen.getByRole('status')).toHaveTextContent(/Loading jobs/i);
    });

    it('should provide sort information to screen readers', () => {
      render(<JobManagementTable {...defaultProps} />);

      const sortedColumn = screen.getByRole('columnheader', { name: /job id/i });
      expect(sortedColumn).toHaveAttribute('aria-sort', 'ascending');
    });
  });

  describe('Error Handling', () => {
    it('should handle missing job data gracefully', () => {
      const incompleteJobs = [
        {
          jobid: 1,
          schedule: '0 0 * * *',
          command: 'SELECT 1',
          active: true,
          // Missing optional fields
        },
      ] as CronJob[];

      render(<JobManagementTable {...defaultProps} jobs={incompleteJobs} />);

      expect(screen.getByText('SELECT 1')).toBeInTheDocument();
      expect(screen.getByText('N/A')).toBeInTheDocument(); // For missing success rate
    });

    it('should handle action errors gracefully', async () => {
      const user = userEvent.setup();
      const mockOnToggleJob = vi.fn().mockRejectedValue(new Error('Toggle failed'));
      render(<JobManagementTable {...defaultProps} onToggleJob={mockOnToggleJob} />);

      const toggleSwitch = screen.getAllByRole('switch')[0];
      await user.click(toggleSwitch);

      // Should not crash the component
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    it('should validate schedule format during editing', async () => {
      const user = userEvent.setup();
      render(<JobManagementTable {...defaultProps} />);

      const scheduleCell = screen.getByText('0 0 * * *');
      await user.dblClick(scheduleCell);

      const input = screen.getByDisplayValue('0 0 * * *');
      await user.clear(input);
      await user.type(input, '60 25 * * *'); // Invalid values
      await user.keyboard('{Enter}');

      expect(screen.getByText(/Invalid minute value/i)).toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    it('should handle large job lists efficiently', () => {
      const largeJobList = Array.from({ length: 1000 }, (_, i) => ({
        ...mockJobs[0],
        jobid: i + 1,
        command: `SELECT ${i + 1}`,
      }));

      const startTime = Date.now();
      render(<JobManagementTable {...defaultProps} jobs={largeJobList} />);
      const endTime = Date.now();

      // Should render within reasonable time
      expect(endTime - startTime).toBeLessThan(1000); // 1 second
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    it('should virtualize rows for very large datasets', () => {
      const veryLargeJobList = Array.from({ length: 10000 }, (_, i) => ({
        ...mockJobs[0],
        jobid: i + 1,
        command: `SELECT ${i + 1}`,
      }));

      render(<JobManagementTable {...defaultProps} jobs={veryLargeJobList} />);

      // Should only render visible rows
      const rows = screen.getAllByRole('row');
      expect(rows.length).toBeLessThan(100); // Much less than 10000
    });

    it('should debounce rapid action clicks', async () => {
      const user = userEvent.setup();
      const mockOnRunNow = vi.fn();
      render(<JobManagementTable {...defaultProps} onRunNow={mockOnRunNow} />);

      const runButton = screen.getAllByRole('button', { name: /run now/i })[0];

      // Rapid clicks
      await user.click(runButton);
      await user.click(runButton);
      await user.click(runButton);

      // Should only call once due to debouncing
      expect(mockOnRunNow).toHaveBeenCalledTimes(1);
    });
  });

  describe('Real-time Updates', () => {
    it('should update display when job data changes', () => {
      const { rerender } = render(<JobManagementTable {...defaultProps} />);

      expect(screen.getByText('95.5%')).toBeInTheDocument();

      const updatedJobs = [
        { ...mockJobs[0], successRate: 98.0 },
        ...mockJobs.slice(1),
      ];

      rerender(<JobManagementTable {...defaultProps} jobs={updatedJobs} />);

      expect(screen.getByText('98.0%')).toBeInTheDocument();
    });

    it('should highlight changed values', () => {
      const { rerender } = render(<JobManagementTable {...defaultProps} />);

      const updatedJobs = [
        { ...mockJobs[0], isRunning: true },
        ...mockJobs.slice(1),
      ];

      rerender(<JobManagementTable {...defaultProps} jobs={updatedJobs} />);

      // Should show running indicator with animation
      const runningIndicator = screen.getByTestId('running-indicator-1');
      expect(runningIndicator).toHaveClass('animate-pulse');
    });

    it('should maintain scroll position during updates', () => {
      const scrollSpy = vi.fn();
      Object.defineProperty(Element.prototype, 'scrollTop', {
        get: () => 100,
        set: scrollSpy,
      });

      const { rerender } = render(<JobManagementTable {...defaultProps} />);

      const updatedJobs = [...mockJobs, { ...mockJobs[0], jobid: 4 }];
      rerender(<JobManagementTable {...defaultProps} jobs={updatedJobs} />);

      // Should maintain scroll position
      expect(scrollSpy).not.toHaveBeenCalled();
    });
  });
});