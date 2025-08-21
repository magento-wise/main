/**
 * Enhanced Dashboard Component Integration Tests
 * Tests conditional rendering based on real status, spinner display logic,
 * manual action triggers, error state handling and recovery
 */

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { NewSuggestionsCard } from '../NewSuggestionsCard'
import { AwaitingApprovalCard } from '../AwaitingApprovalCard'
import { JobQueueModal } from '../JobQueueModal'

// Mock the hooks
vi.mock('@/hooks/useRealProcessingStatus', () => ({
  useRealProcessingStatus: vi.fn(),
  useJobQueue: vi.fn(),
  useChannelScanStatus: vi.fn(),
  useSystemHealth: vi.fn()
}))

vi.mock('@/hooks/useManualScan', () => ({
  useManualScan: vi.fn()
}))

vi.mock('@/utils/memoryManagement', () => ({
  useMemoryManager: vi.fn(() => ({
    setInterval: vi.fn((callback, delay, id) => {
      const intervalId = setInterval(callback, delay)
      return intervalId
    }),
    setTimeout: vi.fn((callback, delay, id) => {
      const timeoutId = setTimeout(callback, delay)
      return timeoutId
    }),
    clearTimer: vi.fn(),
    addSubscription: vi.fn(),
    destroy: vi.fn()
  }))
}))

import { useRealProcessingStatus, useJobQueue, useChannelScanStatus } from '@/hooks/useRealProcessingStatus'
import { useManualScan } from '@/hooks/useManualScan'

const mockUseRealProcessingStatus = useRealProcessingStatus as any
const mockUseJobQueue = useJobQueue as any
const mockUseChannelScanStatus = useChannelScanStatus as any
const mockUseManualScan = useManualScan as any

describe('Enhanced Dashboard Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  describe('NewSuggestionsCard - Conditional Rendering Based on Real Status', () => {
    it('should render scanning state when channels are being scanned', () => {
      // Mock scanning state
      mockUseChannelScanStatus.mockReturnValue({
        isScanning: true,
        channelsBeingScanned: 3,
        nextScanIn: '2h 30m',
        lastActivity: '2024-01-15T10:30:00Z',
        newVideosFound: 5
      })

      mockUseManualScan.mockReturnValue({
        triggerManualScan: vi.fn(),
        isScanning: false
      })

      render(<NewSuggestionsCard count={0} />)

      // Should show scanning indicator
      expect(screen.getByText('Scanning 3 channels...')).toBeInTheDocument()
      expect(screen.getByText('Scanning channels for new content...')).toBeInTheDocument()
      
      // Should show spinner
      const spinners = screen.getAllByTestId('loader-icon') || screen.getAllByRole('status')
      expect(spinners.length).toBeGreaterThan(0)
    })

    it('should render idle state when not scanning', () => {
      // Mock idle state
      mockUseChannelScanStatus.mockReturnValue({
        isScanning: false,
        channelsBeingScanned: 0,
        nextScanIn: '1h 15m',
        lastActivity: '2024-01-15T09:00:00Z',
        newVideosFound: 2
      })

      mockUseManualScan.mockReturnValue({
        triggerManualScan: vi.fn(),
        isScanning: false
      })

      render(<NewSuggestionsCard count={0} />)

      // Should show next scan time
      expect(screen.getByText('Next scan in 1h 15m')).toBeInTheDocument()
      
      // Should show manual scan button
      expect(screen.getByText('Scan Channels Now')).toBeInTheDocument()
    })

    it('should render suggestions available state', () => {
      mockUseChannelScanStatus.mockReturnValue({
        isScanning: false,
        channelsBeingScanned: 0,
        nextScanIn: '45m',
        lastActivity: '2024-01-15T10:00:00Z',
        newVideosFound: 8
      })

      mockUseManualScan.mockReturnValue({
        triggerManualScan: vi.fn(),
        isScanning: false
      })

      render(<NewSuggestionsCard count={8} />)

      // Should show suggestions ready
      expect(screen.getByText('8 New Suggestions Ready')).toBeInTheDocument()
      expect(screen.getByText('Review Suggestions')).toBeInTheDocument()
    })
  })

  describe('NewSuggestionsCard - Spinner Display Logic and Manual Actions', () => {
    it('should show spinner during manual scan', async () => {
      const mockTriggerScan = vi.fn()
      
      mockUseChannelScanStatus.mockReturnValue({
        isScanning: false,
        channelsBeingScanned: 0,
        nextScanIn: '30m',
        lastActivity: null,
        newVideosFound: 0
      })

      mockUseManualScan.mockReturnValue({
        triggerManualScan: mockTriggerScan,
        isScanning: true // Manual scan in progress
      })

      render(<NewSuggestionsCard count={0} />)

      // Should show manual scanning state
      expect(screen.getByText('Manual scan in progress...')).toBeInTheDocument()
      expect(screen.getByText('Starting...')).toBeInTheDocument()
    })

    it('should trigger manual scan when button is clicked', async () => {
      const user = userEvent.setup()
      const mockTriggerScan = vi.fn()
      
      mockUseChannelScanStatus.mockReturnValue({
        isScanning: false,
        channelsBeingScanned: 0,
        nextScanIn: '30m',
        lastActivity: null,
        newVideosFound: 0
      })

      mockUseManualScan.mockReturnValue({
        triggerManualScan: mockTriggerScan,
        isScanning: false
      })

      render(<NewSuggestionsCard count={0} />)

      const scanButton = screen.getByText('Scan Channels Now')
      await user.click(scanButton)

      expect(mockTriggerScan).toHaveBeenCalledTimes(1)
    })

    it('should disable manual scan button when already scanning', () => {
      mockUseChannelScanStatus.mockReturnValue({
        isScanning: true, // System scan in progress
        channelsBeingScanned: 2,
        nextScanIn: '30m',
        lastActivity: null,
        newVideosFound: 0
      })

      mockUseManualScan.mockReturnValue({
        triggerManualScan: vi.fn(),
        isScanning: false
      })

      render(<NewSuggestionsCard count={0} />)

      const scanButton = screen.getByText('Scanning...')
      expect(scanButton).toBeDisabled()
    })
  })

  describe('AwaitingApprovalCard - Processing Status Display', () => {
    it('should show processing state with progress', () => {
      mockUseRealProcessingStatus.mockReturnValue({
        isProcessing: true,
        activeJobs: 2,
        currentTask: 'Generating: "AI Marketing Trends 2024"',
        estimatedTime: '8 minutes',
        progress: 65,
        lastActivity: '2024-01-15T10:30:00Z'
      })

      mockUseJobQueue.mockReturnValue({
        jobs: [
          {
            id: '1',
            title: 'AI Marketing Trends 2024',
            operation: 'Generating content',
            status: 'processing',
            progress: 65,
            estimatedTimeRemaining: '8 minutes',
            createdAt: '2024-01-15T10:00:00Z'
          }
        ]
      })

      render(<AwaitingApprovalCard count={1} />)

      // Should show processing indicator
      expect(screen.getByText('Generating: "AI Marketing Trends 2024"')).toBeInTheDocument()
      expect(screen.getByText('Est. completion: 8 minutes')).toBeInTheDocument()
      
      // Should show spinner
      const spinners = screen.getAllByTestId('loader-icon') || screen.getAllByRole('status')
      expect(spinners.length).toBeGreaterThan(0)
    })

    it('should show ready state when processing is complete', () => {
      mockUseRealProcessingStatus.mockReturnValue({
        isProcessing: false,
        activeJobs: 0,
        currentTask: null,
        estimatedTime: null,
        progress: 0,
        lastActivity: '2024-01-15T10:25:00Z'
      })

      mockUseJobQueue.mockReturnValue({
        jobs: [
          {
            id: '1',
            title: 'AI Marketing Trends 2024',
            operation: 'Ready for review',
            status: 'completed',
            progress: 100,
            estimatedTimeRemaining: 'Complete',
            createdAt: '2024-01-15T10:00:00Z'
          }
        ]
      })

      render(<AwaitingApprovalCard count={1} />)

      // Should show ready state
      expect(screen.getByText('Ready for review')).toBeInTheDocument()
      expect(screen.getByText('1 Articles Ready for Review')).toBeInTheDocument()
      expect(screen.getByText('Review Articles')).toBeInTheDocument()
    })
  })

  describe('Error State Handling and Recovery', () => {
    it('should handle network errors gracefully in NewSuggestionsCard', () => {
      // Mock error state
      mockUseChannelScanStatus.mockReturnValue({
        isScanning: false,
        channelsBeingScanned: 0,
        nextScanIn: 'Unknown',
        lastActivity: null,
        newVideosFound: 0
      })

      mockUseManualScan.mockReturnValue({
        triggerManualScan: vi.fn(),
        isScanning: false
      })

      render(<NewSuggestionsCard count={0} />)

      // Should show fallback state
      expect(screen.getByText('No channels currently being monitored')).toBeInTheDocument()
    })

    it('should handle processing errors in AwaitingApprovalCard', () => {
      mockUseRealProcessingStatus.mockReturnValue({
        isProcessing: false,
        activeJobs: 0,
        currentTask: null,
        estimatedTime: null,
        progress: 0,
        lastActivity: null
      })

      mockUseJobQueue.mockReturnValue({
        jobs: [
          {
            id: '1',
            title: 'Failed Article',
            operation: 'Generation failed',
            status: 'failed',
            progress: 0,
            estimatedTimeRemaining: 'Failed',
            createdAt: '2024-01-15T10:00:00Z',
            errorMessage: 'Network timeout during generation'
          }
        ]
      })

      render(<AwaitingApprovalCard count={0} />)

      // Should show error state
      expect(screen.getByText('No content currently in the approval pipeline')).toBeInTheDocument()
    })

    it('should recover from error state when data becomes available', async () => {
      // Start with error state
      mockUseChannelScanStatus.mockReturnValue({
        isScanning: false,
        channelsBeingScanned: 0,
        nextScanIn: 'Unknown',
        lastActivity: null,
        newVideosFound: 0
      })

      mockUseManualScan.mockReturnValue({
        triggerManualScan: vi.fn(),
        isScanning: false
      })

      const { rerender } = render(<NewSuggestionsCard count={0} />)

      // Should show error state initially
      expect(screen.getByText('No channels currently being monitored')).toBeInTheDocument()

      // Update to successful state
      mockUseChannelScanStatus.mockReturnValue({
        isScanning: false,
        channelsBeingScanned: 0,
        nextScanIn: '1h 30m',
        lastActivity: '2024-01-15T10:30:00Z',
        newVideosFound: 3
      })

      rerender(<NewSuggestionsCard count={3} />)

      // Should show recovered state
      expect(screen.getByText('Next scan in 1h 30m')).toBeInTheDocument()
      expect(screen.getByText('3 New Suggestions Ready')).toBeInTheDocument()
    })
  })

  describe('JobQueueModal Integration', () => {
    it('should open and display job queue when View Queue is clicked', async () => {
      const user = userEvent.setup()
      
      mockUseChannelScanStatus.mockReturnValue({
        isScanning: false,
        channelsBeingScanned: 0,
        nextScanIn: '1h',
        lastActivity: null,
        newVideosFound: 0
      })

      mockUseManualScan.mockReturnValue({
        triggerManualScan: vi.fn(),
        isScanning: false
      })

      render(<NewSuggestionsCard count={0} />)

      const viewQueueButton = screen.getByText('View Queue')
      await user.click(viewQueueButton)

      // Modal should be rendered (we'll test the modal separately)
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    it('should display job details in modal', () => {
      mockUseJobQueue.mockReturnValue({
        jobs: [
          {
            id: '1',
            title: 'Test Article',
            operation: 'Generating content',
            status: 'processing',
            progress: 45,
            estimatedTimeRemaining: '5 minutes',
            createdAt: '2024-01-15T10:00:00Z'
          },
          {
            id: '2',
            title: 'Another Article',
            operation: 'Queued for generation',
            status: 'queued',
            progress: 0,
            estimatedTimeRemaining: '10 minutes',
            createdAt: '2024-01-15T10:05:00Z'
          }
        ],
        isLoading: false
      })

      render(<JobQueueModal stage="awaiting_approval" isOpen={true} onClose={vi.fn()} />)

      // Should display job details
      expect(screen.getByText('Test Article')).toBeInTheDocument()
      expect(screen.getByText('Another Article')).toBeInTheDocument()
      expect(screen.getByText('Generating content')).toBeInTheDocument()
      expect(screen.getByText('Queued for generation')).toBeInTheDocument()
    })

    it('should handle job retry functionality', async () => {
      const user = userEvent.setup()
      
      mockUseJobQueue.mockReturnValue({
        jobs: [
          {
            id: '1',
            title: 'Failed Article',
            operation: 'Generation failed',
            status: 'failed',
            progress: 0,
            estimatedTimeRemaining: 'Failed',
            createdAt: '2024-01-15T10:00:00Z',
            errorMessage: 'Network timeout'
          }
        ],
        isLoading: false
      })

      render(<JobQueueModal stage="awaiting_approval" isOpen={true} onClose={vi.fn()} />)

      const retryButton = screen.getByText('Retry')
      await user.click(retryButton)

      // Should show retrying state
      await waitFor(() => {
        expect(screen.getByText('Retrying...')).toBeInTheDocument()
      })
    })
  })

  describe('Real-time Updates', () => {
    it('should update display when processing status changes', async () => {
      // Mock initial idle state
      mockUseRealProcessingStatus.mockReturnValue({
        isProcessing: false,
        activeJobs: 0,
        currentTask: null,
        estimatedTime: null,
        progress: 0,
        lastActivity: null
      })

      mockUseJobQueue.mockReturnValue({
        jobs: [],
        isLoading: false
      })

      const { rerender } = render(<AwaitingApprovalCard count={0} />)

      // Should show idle state
      expect(screen.getByText('Ready for review')).toBeInTheDocument()

      // Update to processing state
      mockUseRealProcessingStatus.mockReturnValue({
        isProcessing: true,
        activeJobs: 1,
        currentTask: 'Generating new article',
        estimatedTime: '5 minutes',
        progress: 30,
        lastActivity: '2024-01-15T10:30:00Z'
      })

      rerender(<AwaitingApprovalCard count={0} />)

      // Should show processing state
      expect(screen.getByText('Generating new article')).toBeInTheDocument()
      expect(screen.getByText('Est. completion: 5 minutes')).toBeInTheDocument()
    })

    it('should handle rapid state changes without memory leaks', async () => {
      const { rerender, unmount } = render(<NewSuggestionsCard count={0} />)

      // Simulate rapid state changes
      for (let i = 0; i < 10; i++) {
        mockUseChannelScanStatus.mockReturnValue({
          isScanning: i % 2 === 0,
          channelsBeingScanned: i,
          nextScanIn: `${i}h`,
          lastActivity: null,
          newVideosFound: i
        })

        rerender(<NewSuggestionsCard count={i} />)
      }

      // Component should handle rapid updates gracefully
      expect(screen.getByText('9 New Suggestions Ready')).toBeInTheDocument()

      // Cleanup should not throw errors
      expect(() => unmount()).not.toThrow()
    })
  })
})