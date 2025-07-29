# Requirements Document

## Introduction

The AuthorityRank Content Dashboard currently shows misleading loading indicators and fake processing states that don't represent actual system activity. This enhancement will transform the dashboard to display ONLY real processing status based on actual database queries, creating a professional, transparent pipeline that users can trust. The system will eliminate all fake spinners and replace them with conditional real-time indicators that accurately reflect the current state of content processing jobs.

## Requirements

### Requirement 1

**User Story:** As a content manager, I want to see only real processing indicators so that I can trust the dashboard status and make informed decisions about the content pipeline.

#### Acceptance Criteria

1. WHEN the dashboard loads THEN the system SHALL query the actual database for running jobs instead of showing fake loading states
2. WHEN no jobs are actually processing THEN the system SHALL show idle status indicators instead of spinning loaders
3. WHEN jobs are actively running THEN the system SHALL display real-time progress with actual job counts and estimated completion times
4. WHEN a processing stage has no active jobs THEN the system SHALL show "Queue ready" or similar idle state messaging

### Requirement 2

**User Story:** As a system administrator, I want accurate job queue visibility so that I can monitor system performance and identify bottlenecks in the content pipeline.

#### Acceptance Criteria

1. WHEN viewing any pipeline stage THEN the system SHALL display the actual number of jobs in each status (queued, processing, completed, failed)
2. WHEN jobs are processing THEN the system SHALL show the current operation being performed and estimated time remaining
3. WHEN viewing job details THEN the system SHALL provide real-time progress percentages based on actual job completion status
4. WHEN jobs fail THEN the system SHALL display error information and provide retry functionality

### Requirement 3

**User Story:** As a content creator, I want to see real channel scanning status so that I know when new content suggestions will be available.

#### Acceptance Criteria

1. WHEN channels are being scanned THEN the system SHALL show the actual number of channels being processed
2. WHEN no scanning is active THEN the system SHALL display the next scheduled scan time
3. WHEN manual scan is triggered THEN the system SHALL show real scanning progress and disable the scan button until completion
4. WHEN new videos are found THEN the system SHALL display the actual count of new suggestions available

### Requirement 4

**User Story:** As a user, I want to see the real publishing schedule so that I can understand when my approved articles will go live.

#### Acceptance Criteria

1. WHEN viewing the publishing queue THEN the system SHALL display the actual scheduled publishing times from the database
2. WHEN articles are being published THEN the system SHALL show real-time publishing progress to WordPress
3. WHEN no publishing is active THEN the system SHALL show the next scheduled publishing time
4. WHEN publishing fails THEN the system SHALL display error information and allow manual retry

### Requirement 5

**User Story:** As a system user, I want accurate system health monitoring so that I can understand the overall status of the content pipeline.

#### Acceptance Criteria

1. WHEN viewing system status THEN the system SHALL display actual counts of active jobs across all pipeline stages
2. WHEN system issues occur THEN the system SHALL show warning or error status with specific problem descriptions
3. WHEN all systems are operational THEN the system SHALL display "All Systems Operational" with green indicators
4. WHEN refreshing system status THEN the system SHALL query real database state and update indicators accordingly

### Requirement 6

**User Story:** As a developer, I want smart refresh intervals so that the dashboard updates efficiently without overwhelming the database with unnecessary queries.

#### Acceptance Criteria

1. WHEN jobs are actively processing THEN the system SHALL refresh status every 10 seconds
2. WHEN the system is idle THEN the system SHALL refresh status every 60 seconds
3. WHEN errors are detected THEN the system SHALL refresh status every 30 seconds
4. WHEN manual refresh is triggered THEN the system SHALL immediately query the database and update all status indicators