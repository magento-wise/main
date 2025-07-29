# Implementation Plan

- [x] 1. Fix existing database schema issues in hooks
  - Update `useRealProcessingStatus` to use correct database table columns
  - Remove references to non-existent tables (`content_queue`, `channel_scan_jobs`, `scheduled_scans`)
  - Map actual database columns from `articles`, `article_previews`, `youtube_channels` tables
  - _Requirements: 1.1, 1.2, 1.3_

- [ ] 2. Implement core real processing status detection
  - [x] 2.1 Create enhanced `useRealProcessingStatus` hook with stage-specific logic
    - Write database queries for each pipeline stage using actual table schema
    - Implement smart refresh intervals (10s processing, 60s idle, 30s error)
    - Add proper TypeScript interfaces for all return types
    - _Requirements: 1.1, 1.2, 6.1, 6.2, 6.3_

  - [x] 2.2 Implement `useChannelScanStatus` hook for real scanning detection
    - Query `article_previews` for recent creations to detect active scanning
    - Calculate next scan time based on `youtube_channels.last_processed_at`
    - Count actual new videos found from database records
    - _Requirements: 3.1, 3.2, 3.4_

  - [x] 2.3 Create `useSystemHealth` hook for overall monitoring
    - Count active jobs across all pipeline stages from real database queries
    - Monitor active channels from `youtube_channels` table
    - Implement health status logic (healthy/warning/error) based on actual conditions
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 3. Build manual action hooks and utilities
  - [x] 3.1 Create `useManualScan` hook for triggering channel scans
    - Implement edge function call to `youtube-monitor` for manual scans
    - Add loading state management and error handling
    - Provide user feedback through toast notifications
    - _Requirements: 3.3_

  - [x] 3.2 Implement `useJobQueue` hook for detailed job management
    - Query stage-specific job details with progress calculation
    - Add retry functionality for failed jobs
    - Implement job progress calculation based on workflow stages and age
    - _Requirements: 2.1, 2.2, 2.3_

- [x] 4. Update NewSuggestionsCard with real status indicators
  - Remove fake loading states and replace with conditional real-time indicators
  - Integrate `useChannelScanStatus` and `useManualScan` hooks
  - Show actual channel scan progress and new video counts
  - Add manual scan trigger with proper loading states
  - _Requirements: 1.1, 1.4, 3.1, 3.2, 3.3, 3.4_

- [x] 5. Enhance AwaitingApprovalCard with job progress tracking
  - Integrate `useRealProcessingStatus` hook for awaiting_approval stage
  - Display real job counts and current processing tasks
  - Show actual progress bars based on workflow stages and job age
  - Add job queue modal integration for detailed view
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3_

- [x] 6. Improve PublishingQueueCard with scheduling information
  - Integrate `useRealProcessingStatus` hook for publishing_queue stage
  - Display actual scheduled publishing times from database
  - Show real-time publishing progress to WordPress
  - Add publishing schedule view and manual publishing triggers
  - _Requirements: 1.1, 1.2, 4.1, 4.2, 4.3, 4.4_

- [ ] 7. Create JobQueueModal component for detailed job management
  - [x] 7.1 Build modal component with real-time job status display
    - Create job list with status icons, progress bars, and timestamps
    - Implement 15-second refresh interval for live updates
    - Add job filtering and sorting capabilities
    - _Requirements: 2.1, 2.2, 2.3_

  - [ ] 7.2 Add job retry and error handling functionality
    - Implement retry button for failed jobs with database updates
    - Display error messages and troubleshooting information
    - Add job cancellation capabilities where applicable
    - _Requirements: 2.4_

- [ ] 8. Implement SystemStatusBar with real health monitoring
  - Integrate `useSystemHealth` hook for overall system status
  - Display actual active job counts and channel status
  - Show system health indicators (healthy/warning/error) based on real conditions
  - Add manual refresh functionality and last update timestamps
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 9. Update EnhancedContentDashboard with integrated components
  - Remove fake statistics and replace with real database-driven metrics
  - Integrate all enhanced cards with proper prop passing
  - Add global refresh functionality that updates all components
  - Implement proper error boundaries for graceful failure handling
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ] 10. Add comprehensive error handling and loading states
  - [ ] 10.1 Implement graceful database query failure handling
    - Add try-catch blocks around all database queries
    - Provide fallback states when queries fail
    - Display user-friendly error messages with retry options
    - _Requirements: 1.1, 1.2_

  - [ ] 10.2 Add network connectivity and offline state handling
    - Detect network failures and display appropriate indicators
    - Implement exponential backoff for failed requests
    - Cache last known good state for offline scenarios
    - _Requirements: 6.4_

- [ ] 11. Optimize performance and implement smart refresh management
  - [ ] 11.1 Implement dynamic refresh intervals based on system activity
    - Create refresh interval manager that adjusts based on processing state
    - Optimize database queries with proper indexing considerations
    - Add query result caching to reduce database load
    - _Requirements: 6.1, 6.2, 6.3_

  - [ ] 11.2 Add memory management and cleanup
    - Ensure proper cleanup of intervals and subscriptions
    - Implement component unmount cleanup for all hooks
    - Add memory leak prevention for long-running sessions
    - _Requirements: 6.1, 6.2, 6.3_

- [ ] 12. Create comprehensive test suite
  - [ ] 12.1 Write unit tests for all hooks
    - Mock Supabase client responses for testing
    - Test all processing states (idle, processing, error)
    - Verify smart refresh interval logic and progress calculations
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [ ] 12.2 Write component integration tests
    - Test conditional rendering based on real status
    - Verify spinner display logic and manual action triggers
    - Test error state handling and recovery
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [ ] 13. Final integration and user acceptance testing
  - [ ] 13.1 Integrate all components into main dashboard
    - Test complete workflow from scanning to publishing
    - Verify real-time updates across multiple browser sessions
    - Test manual scan triggers and job retry functionality
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4_

  - [ ] 13.2 Performance testing and optimization
    - Monitor database query performance under load
    - Test refresh interval impact on system resources
    - Optimize for large datasets and high-traffic scenarios
    - _Requirements: 6.1, 6.2, 6.3, 6.4_