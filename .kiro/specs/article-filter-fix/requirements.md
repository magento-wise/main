# Requirements Document

## Introduction

This spec addresses the issue where articles in the "Awaiting Final Approval" workflow stage are not visible when using the article filter dropdown. Users expect to be able to filter and view articles that are pending final approval, but the current implementation shows 0 articles even when data exists in the database.

## Requirements

### Requirement 1: Article Filter Visibility

**User Story:** As a content manager, I want to filter articles by "Awaiting Final Approval" status, so that I can review and manage articles that are ready for final approval.

#### Acceptance Criteria

1. WHEN I navigate to the Articles page THEN I SHALL see a filter dropdown with status options
2. WHEN I select "Awaiting Final Approval" from the status filter THEN I SHALL see all articles with workflow_stage = 'awaiting_banner_approval'
3. WHEN articles exist in the awaiting_banner_approval stage THEN the filter count SHALL display the correct number (e.g., "Awaiting Final Approval (35)")
4. WHEN no articles exist in the awaiting_banner_approval stage THEN the filter SHALL display "Awaiting Final Approval (0)"

### Requirement 2: Database Query Accuracy

**User Story:** As a system administrator, I want the article filtering to query the correct database table and fields, so that all relevant articles are returned.

#### Acceptance Criteria

1. WHEN filtering by workflow stage THEN the system SHALL query the articles table directly
2. WHEN a user has proper permissions THEN the system SHALL return articles based on customer_id matching
3. WHEN the workflow_stage filter is applied THEN the system SHALL map 'awaiting_final_approval' to 'awaiting_banner_approval'
4. WHEN database queries execute THEN they SHALL not return 401 or 500 errors for authorized users

### Requirement 3: User Authentication and Authorization

**User Story:** As a content manager, I want to see only articles that belong to my organization, so that I maintain proper data isolation and security.

#### Acceptance Criteria

1. WHEN I am authenticated THEN I SHALL only see articles where customer_id matches my organization
2. WHEN Row Level Security policies are applied THEN they SHALL allow access based on customer_id relationship
3. WHEN I lack proper permissions THEN the system SHALL return appropriate error messages
4. WHEN articles are linked to previews THEN the system SHALL respect the preview-to-user relationship

### Requirement 4: Error Handling and Debugging

**User Story:** As a developer, I want clear error messages and debugging information, so that I can quickly identify and resolve issues.

#### Acceptance Criteria

1. WHEN database queries fail THEN the system SHALL log specific error details
2. WHEN filtering is applied THEN debug information SHALL be available in browser console
3. WHEN server errors occur THEN they SHALL not prevent the article filtering functionality
4. WHEN authentication fails THEN clear error messages SHALL be displayed to the user

### Requirement 5: Performance and Reliability

**User Story:** As a user, I want the article filtering to work consistently and quickly, so that I can efficiently manage my content workflow.

#### Acceptance Criteria

1. WHEN I apply filters THEN results SHALL appear within 2 seconds under normal conditions
2. WHEN the system experiences server issues THEN article filtering SHALL continue to function independently
3. WHEN multiple users access the system THEN filtering performance SHALL remain consistent
4. WHEN large numbers of articles exist THEN the filtering SHALL remain responsive

## Current State Analysis

Based on investigation, the following issues have been identified:

1. **Database Structure**: 35 articles exist with `workflow_stage = 'awaiting_banner_approval'` for customer_id `543ee13b-2aee-46c0-bfde-c3ec127f6af0`
2. **Search Infrastructure Removed**: All search functionality was removed from the system, which may have broken dependencies in the article filtering system
3. **RLS Policies**: Row Level Security policies exist but may not properly allow access based on customer_id
4. **View vs Table**: The `articles_with_video_info` view returns 0 articles while direct `articles` table contains the data
5. **Server Errors**: Recurring 500 errors from `system-health-update` function may be related to missing search infrastructure
6. **Authentication**: User authentication context may not be properly passed to database queries

## Success Criteria

The implementation will be considered successful when:

1. ✅ Users can select "Awaiting Final Approval" filter and see their articles
2. ✅ The article count displays correctly (e.g., "Awaiting Final Approval (35)")
3. ✅ No 401 or 500 errors occur during normal filtering operations
4. ✅ Articles display with proper "Awaiting Final Approval" status badges
5. ✅ The solution works consistently across different user sessions