# Design Document

## Overview

The Enhanced AuthorityRank Dashboard will be redesigned to display only real processing status based on actual database queries, eliminating all misleading loading indicators. The system will use a smart hook-based architecture that queries actual database tables (`articles`, `article_previews`, `youtube_channels`, `publishing_queue`) to determine real-time processing status and provide transparent, trustworthy pipeline visibility.

## Architecture

### Core Architecture Principles

1. **Database-First Status Detection**: All status indicators must be derived from actual database queries
2. **Smart Refresh Intervals**: Dynamic refresh rates based on actual system activity
3. **Conditional UI Rendering**: Show spinners only when jobs are actually processing
4. **Real-Time Transparency**: Users see exactly what the system is doing, when it's doing it

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                Enhanced Dashboard System                     │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │ Real Status     │  │ Smart Refresh   │  │ Job Queue    │ │
│  │ Detection Hooks │  │ Management      │  │ Management   │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │ New Suggestions │  │ Awaiting        │  │ Publishing   │ │
│  │ Card            │  │ Approval Card   │  │ Queue Card   │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │ System Health   │  │ Job Queue       │  │ Manual       │ │
│  │ Monitor         │  │ Modal           │  │ Actions      │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### 1. Real Processing Status Hooks

#### `useRealProcessingStatus(stage: string)`

**Purpose**: Detect actual background processing for specific workflow stages

**Database Queries**:
- `new_suggestions`: Query `article_previews` for recent creations (last 10 minutes)
- `awaiting_approval`: Query `articles` with `workflow_stage` in `['generating_full_article', 'awaiting_final_approval']`
- `publishing_queue`: Query `publishing_queue` and `articles` with `workflow_stage = 'publishing'`

**Interface**:
```typescript
interface ProcessingStatus {
  isProcessing: boolean;        // TRUE only when jobs actually running
  activeJobs: number;          // Real count from database
  currentTask: string | null;  // Actual operation being performed
  estimatedTime: string | null; // Based on real job age and type
  progress: number;            // Calculated from workflow stage
  lastActivity: string | null; // Timestamp of most recent activity
}
```

**Smart Refresh Logic**:
- Processing: 10 seconds (when `isProcessing = true`)
- Idle: 60 seconds (when `activeJobs = 0`)
- Error: 30 seconds (when errors detected)

#### `useChannelScanStatus()`

**Purpose**: Monitor real channel scanning activity

**Database Queries**:
- Recent `article_previews` creation (indicates active scanning)
- `youtube_channels` with `active_status = true`
- Calculate next scan based on `last_processed_at` timestamps

**Interface**:
```typescript
interface ChannelScanStatus {
  isScanning: boolean;          // TRUE only during actual scans
  channelsBeingScanned: number; // Real count of channels being processed
  nextScanIn: string;          // Calculated from last_processed_at
  lastActivity: string | null; // Most recent scan activity
  newVideosFound: number;      // Count from recent article_previews
}
```

#### `useJobQueue(stage: string)`

**Purpose**: Provide detailed job queue information with retry capabilities

**Database Queries**:
- Stage-specific queries to relevant tables
- Job progress calculation based on workflow stages
- Error tracking and retry functionality

**Interface**:
```typescript
interface QueueJob {
  id: string;
  title: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;            // Calculated from workflow stage and age
  estimatedTimeRemaining: string;
  createdAt: string;
  operation: string;           // Human-readable operation description
  errorMessage?: string;
}
```

### 2. Enhanced Pipeline Stage Cards

#### New Suggestions Card

**Real Status Indicators**:
- Show spinner ONLY when `scanStatus.isScanning = true`
- Display actual channel count being scanned
- Show real next scan time based on database timestamps
- Manual scan trigger with real progress feedback

**Empty State Logic**:
```typescript
// ❌ NEVER show fake loading
if (count === 0 && !scanStatus.isScanning) {
  // Show empty state with manual scan option
}

// ✅ ONLY show spinner when actually scanning
if (scanStatus.isScanning) {
  // Show real scanning progress
}
```

#### Awaiting Approval Card

**Real Status Detection**:
- Query `articles` table for `workflow_stage` in generation states
- Show progress based on actual job age and stage
- Display real job counts and estimated completion times

**Job Progress Calculation**:
```typescript
const calculateJobProgress = (job: any): number => {
  const workflow = job.workflow_stage;
  const ageMinutes = (Date.now() - new Date(job.created_at).getTime()) / (1000 * 60);
  
  switch (workflow) {
    case 'queued_for_generation': return Math.min(10, ageMinutes * 2);
    case 'generating_full_article': return Math.min(80, 10 + ageMinutes * 3);
    case 'awaiting_final_approval': return 90;
    default: return Math.min(50, ageMinutes * 2);
  }
};
```

#### Publishing Queue Card

**Real Publishing Status**:
- Query `publishing_queue` table for active publishing jobs
- Show actual scheduled publishing times
- Display real-time publishing progress to WordPress

### 3. System Health Monitoring

#### `useSystemHealth()`

**Health Status Logic**:
```typescript
const determineSystemHealth = (activeJobs: number, activeChannels: number) => {
  if (activeChannels === 0) return 'error';      // No active channels
  if (activeJobs > 20) return 'warning';         // High load
  return 'healthy';                              // Normal operation
};
```

**Real Metrics**:
- Active jobs count from actual database queries
- Active channels from `youtube_channels` table
- System issues based on real conditions

### 4. Job Queue Modal

**Real-Time Job Management**:
- Live job status updates every 15 seconds
- Real progress bars based on workflow stages
- Retry functionality for failed jobs
- Error message display with actionable information

## Data Models

### Database Schema Integration

**Existing Tables Used**:
- `articles`: Main content table with `workflow_stage` and `status` columns
- `article_previews`: Preview generation tracking with `status` column
- `youtube_channels`: Channel monitoring with `active_status` and `last_processed_at`
- `publishing_queue`: Publishing job management

**Status Mapping**:
```typescript
// Map database workflow_stage to UI status
const mapWorkflowToStatus = (workflow: string) => {
  switch (workflow) {
    case 'queued_for_generation': return 'queued';
    case 'generating_full_article': return 'processing';
    case 'awaiting_final_approval': return 'completed';
    case 'publishing': return 'processing';
    default: return 'queued';
  }
};
```

### Progress Calculation Model

**Time-Based Progress**:
- Use job creation time and current time to calculate progress
- Different progress curves for different workflow stages
- Realistic time estimates based on actual processing patterns

**Workflow Stage Timing**:
- `generating_full_article`: 12 minutes average
- `publishing`: 5 minutes average
- `processing` (previews): 8 minutes average

## Error Handling

### Database Query Failures

**Graceful Degradation**:
```typescript
try {
  const { data, error } = await supabase.from('articles').select('*');
  if (error) throw error;
  // Process data
} catch (error) {
  console.error('Database query failed:', error);
  // Set safe fallback state
  setStatus({
    isProcessing: false,
    activeJobs: 0,
    currentTask: null,
    estimatedTime: null,
  });
}
```

### Network Connectivity Issues

**Smart Retry Logic**:
- Exponential backoff for failed requests
- Visual indicators for connection issues
- Offline state handling

### Invalid Data Handling

**Data Validation**:
- Validate database responses before state updates
- Handle missing or malformed data gracefully
- Provide meaningful error messages to users

## Testing Strategy

### Unit Testing

**Hook Testing**:
- Mock Supabase client responses
- Test all processing states (idle, processing, error)
- Verify smart refresh interval logic
- Test progress calculation functions

**Component Testing**:
- Test conditional rendering based on real status
- Verify spinner display logic
- Test manual action triggers
- Validate error state handling

### Integration Testing

**Database Integration**:
- Test with real database in development environment
- Verify query performance under load
- Test edge cases (empty tables, network failures)

**End-to-End Testing**:
- Test complete workflow from scanning to publishing
- Verify real-time updates across multiple browser tabs
- Test manual scan triggers and job retries

### Performance Testing

**Query Optimization**:
- Monitor database query performance
- Test refresh interval impact on database load
- Optimize queries for large datasets

**Memory Management**:
- Test for memory leaks in long-running sessions
- Verify proper cleanup of intervals and subscriptions

## Implementation Phases

### Phase 1: Core Hook Implementation
- Implement `useRealProcessingStatus` with actual database queries
- Create `useChannelScanStatus` for scanning detection
- Build `useSystemHealth` for overall monitoring

### Phase 2: Enhanced Card Components
- Update NewSuggestionsCard with real status indicators
- Enhance AwaitingApprovalCard with job progress
- Improve PublishingQueueCard with scheduling info

### Phase 3: Job Queue Management
- Implement JobQueueModal with real-time updates
- Add retry functionality for failed jobs
- Create manual scan trigger system

### Phase 4: System Integration
- Integrate all components into main dashboard
- Add system health monitoring
- Implement smart refresh management

### Phase 5: Testing and Optimization
- Comprehensive testing of all components
- Performance optimization
- User acceptance testing