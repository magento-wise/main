# YouTube API Rotation Fix - Requirements Document

## Introduction

This spec addresses the issue where the YouTube API rotation system incorrectly reports "No active YouTube keys available" every 30 minutes, even though the API keys are working correctly as confirmed by the Full Diagnostic test. The automated rotation system has a bug in its checking process that fails to properly detect working YouTube API keys.

## Requirements

### Requirement 1: Accurate Key Detection

**User Story:** As a system administrator, I want the YouTube API rotation system to correctly detect working API keys, so that I don't receive false error alerts.

#### Acceptance Criteria

1. WHEN the system checks for active YouTube API keys THEN it SHALL correctly identify all working keys in the database
2. WHEN YouTube API keys are stored in any supported table THEN the rotation system SHALL find and validate them
3. WHEN API keys pass the Full Diagnostic test THEN the rotation system SHALL recognize them as active
4. WHEN no actual key failures occur THEN the system SHALL NOT generate "YouTube API Rotation Failed" alerts

### Requirement 2: Proper Database Query Logic

**User Story:** As a developer, I want the rotation system to query the correct database tables and fields, so that it finds all available YouTube API keys.

#### Acceptance Criteria

1. WHEN querying for YouTube keys THEN the system SHALL check all relevant database tables (platform_api_keys, customers, etc.)
2. WHEN multiple provider names exist for YouTube THEN the system SHALL check all variations (youtube, youtube_v3, youtube_data, etc.)
3. WHEN keys have different status values THEN the system SHALL properly interpret active vs inactive keys
4. WHEN the database schema changes THEN the rotation system SHALL adapt to find keys in the correct location

### Requirement 3: Consistent Health Monitoring

**User Story:** As a system administrator, I want the health monitoring system to provide accurate status reports, so that I can trust the system alerts.

#### Acceptance Criteria

1. WHEN the Full Diagnostic shows all keys working THEN the rotation health check SHALL report the same status
2. WHEN keys are actually working THEN the activeKeys count SHALL be greater than 0
3. WHEN the rotation system runs every 30 minutes THEN it SHALL use the same validation logic as the diagnostic tool
4. WHEN false positives occur THEN the system SHALL provide detailed logging to identify the root cause

### Requirement 4: Error Handling and Logging

**User Story:** As a developer, I want detailed logging and error handling in the rotation system, so that I can quickly identify and resolve issues.

#### Acceptance Criteria

1. WHEN the rotation system checks keys THEN it SHALL log the query results and key counts
2. WHEN database queries fail THEN the system SHALL log specific error details
3. WHEN key validation occurs THEN the system SHALL log which keys were found and their status
4. WHEN alerts are generated THEN they SHALL include diagnostic information to help with troubleshooting

### Requirement 5: Alignment with Diagnostic Tool

**User Story:** As a system administrator, I want the rotation system and diagnostic tool to use the same validation logic, so that their results are consistent.

#### Acceptance Criteria

1. WHEN both systems check API keys THEN they SHALL use identical database queries
2. WHEN both systems validate keys THEN they SHALL use the same criteria for determining if a key is active
3. WHEN the diagnostic tool shows keys as working THEN the rotation system SHALL report the same status
4. WHEN changes are made to one system THEN the other system SHALL be updated to maintain consistency

## Current State Analysis

Based on investigation, the following issues have been identified:

1. **Database Query Mismatch**: The `AutomatedKeyRotationService.getAllYouTubeKeys()` method queries `platform_api_keys` table with `provider = 'youtube'`, but the actual keys may be stored differently
2. **Provider Name Variations**: YouTube keys might be stored with different provider names (youtube_v3, youtube_data, etc.)
3. **Table Location**: YouTube API keys might be stored in the `customers` table (`youtube_api_key` field) rather than `platform_api_keys`
4. **Status Field Interpretation**: The rotation system expects specific status values ('active', 'disabled', etc.) that may not match the actual database schema
5. **Validation Logic Difference**: The Full Diagnostic tool and rotation system use different methods to validate keys
6. **False Alert Generation**: The SystemHealthMonitor generates critical alerts based on incorrect activeKeys count

## Success Criteria

The implementation will be considered successful when:

1. ✅ The rotation system correctly identifies all working YouTube API keys
2. ✅ No false "YouTube API Rotation Failed" alerts are generated when keys are working
3. ✅ The activeKeys count matches the number of working keys shown in Full Diagnostic
4. ✅ The rotation system and diagnostic tool report consistent results
5. ✅ Detailed logging helps identify any future issues quickly
6. ✅ The system works reliably without generating false alerts every 30 minutes

## Technical Investigation Needed

To complete the fix, the following technical investigation is required:

1. **Database Schema Analysis**: Determine where YouTube API keys are actually stored
2. **Provider Name Mapping**: Identify all possible provider names used for YouTube keys
3. **Status Field Analysis**: Understand how key status is represented in the database
4. **Diagnostic Tool Logic**: Analyze how the Full Diagnostic determines key validity
5. **Query Optimization**: Ensure the rotation system uses the same logic as the diagnostic tool