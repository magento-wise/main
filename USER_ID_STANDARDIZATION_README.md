# User ID Standardization Migration

## Overview

This document outlines the comprehensive migration from `customer_id` to `user_id` across the entire system. The goal is to eliminate duplication and standardize on a single user identifier throughout the application.

## Problem Statement

The system currently uses both `customer_id` and `user_id` in different tables, creating:
- **Duplication**: Same user referenced by two different IDs
- **Inconsistency**: Some tables use `customer_id`, others use `user_id`
- **Complexity**: Developers need to remember which ID to use where
- **Maintenance overhead**: Changes require updates in multiple places

## Solution

Standardize all tables to use `user_id` exclusively, removing `customer_id` entirely.

## Migration Files

### 1. Database Migration
**File**: `supabase/migrations/20250730000021-comprehensive-user-id-standardization.sql`

**What it does**:
- Adds `user_id` column to all tables currently using `customer_id`
- Populates `user_id` from `customers.user_id` based on `customer_id` relationship
- Updates all RLS policies to use `user_id = auth.uid()`
- Creates performance indexes on `user_id`
- Drops `customer_id` columns after data migration
- Updates database functions to use `user_id`

**Tables affected**:
- `articles`
- `youtube_channels`
- `article_banners`
- `notifications`
- `platform_connections`
- `publishing_queue`
- `reviews`
- `ai_service_usage`
- `youtube_api_keys`
- `daily_banner_previews`

### 2. TypeScript Types Update
**File**: `src/integrations/supabase/types.ts`

**What it does**:
- Removes `customer_id` from all type definitions
- Adds `user_id` to all relevant interfaces
- Updates `Row`, `Insert`, and `Update` interfaces
- Removes foreign key relationships to `customers` table

### 3. Application Code Update Script
**File**: `update-customer-id-to-user-id.js`

**What it does**:
- Automatically updates all `customer_id` references to `user_id`
- Handles database queries, object properties, type definitions
- Updates variable names, comments, and error messages
- Processes 50+ files across the codebase

## Migration Process

### Step 1: Database Migration
```bash
# Apply the database migration
npx supabase db push
```

### Step 2: TypeScript Types Update
The types file has been updated to reflect the new schema.

### Step 3: Application Code Update
```bash
# Run the update script
node update-customer-id-to-user-id.js

# Or do a dry run first
node update-customer-id-to-user-id.js --dry-run
```

### Step 4: Manual Review
After running the script, manually review:
- Database queries in components
- Service layer code
- Hook implementations
- Edge functions

### Step 5: Testing
Test all affected functionality:
- User authentication and authorization
- Article creation and management
- YouTube channel operations
- Usage tracking and billing
- Admin functions

## Files Updated by Script

### Pages (11 files)
- `src/pages/SmartYouTubeRecommendations.tsx`
- `src/pages/ChannelRecommendationsNew.tsx`
- `src/pages/WebsiteAnalysis.tsx`
- `src/pages/SystemMonitor.tsx`
- `src/pages/Dashboard.tsx`
- `src/pages/YouTubeScanControl.tsx`
- `src/pages/AuthorityDashboard.tsx`
- `src/pages/DevDebugDashboard.tsx`
- `src/pages/admin/Users.tsx`
- `src/pages/ArticleCountInvestigation.tsx`
- `src/pages/admin/ApprovedArticlesBackup.tsx`

### Components (15 files)
- `src/components/NewSuggestionsTab.tsx`
- `src/components/system-monitor/ArticlesTab.tsx`
- `src/components/customer/UsageDashboardWidget.tsx`
- `src/components/customer/UsageProgressBar.tsx`
- `src/components/debug/BannerGenerationDebug.tsx`
- `src/components/debug/PipelineStageIndicator.tsx`
- `src/components/debug/ArticlePipelineDebugTable.tsx`
- `src/components/debug/ProcessingIndicator.tsx`
- `src/components/debug/ManualArticleGenerator.tsx`
- `src/components/debug/NewSuggestionsDiagnostic.tsx`
- `src/components/customer/UsageLimitsManager.tsx`
- `src/components/debug/BackgroundJobIndicator.tsx`
- `src/components/debug/YouTubeChannelMonitoringTable.tsx`
- `src/components/debug/CustomerArticleSummary.tsx`

### Services (7 files)
- `src/services/UnifiedYouTubeKeyDetector.ts`
- `src/services/CorrectedBannerService.ts`
- `src/services/YouTubeChannelService.ts`
- `src/services/ArticlePublishingService.ts`
- `src/services/AutomaticBannerService.ts`
- `src/services/ArticlePreviewService.ts`
- `src/services/directApiGeneration.ts`

### Hooks (12 files)
- `src/hooks/useWordPressPublishing.tsx`
- `src/hooks/useRealTimeWorkflowUpdates.tsx`
- `src/hooks/useBillingPlan.tsx`
- `src/hooks/useRealtimeData.tsx`
- `src/hooks/useContentWorkflowData.tsx`
- `src/hooks/useBannerPrompts.ts`
- `src/components/support/useSupportTicketSubmission.ts`
- `src/hooks/admin/useProcessingQueue.ts`
- `src/hooks/useCustomInstructions.ts`
- `src/hooks/useChannelAvatarExtraction.ts`
- `src/hooks/useRealProcessingStatus.ts`
- `src/hooks/useUserWorkflowData.ts`

### Edge Functions (1 file)
- `supabase/functions/lightweight-youtube-scanner/index.ts`

## Pattern Replacements

The script performs the following replacements:

### Database Queries
```typescript
// Before
.eq('customer_id', customer.id)
.eq('customer_id', customerId)

// After
.eq('user_id', user.id)
.eq('user_id', userId)
```

### Object Properties
```typescript
// Before
customer_id: customer.id
customer_id: customerId

// After
user_id: user.id
user_id: userId
```

### Type Definitions
```typescript
// Before
customer_id: string
customer_id?: string | null

// After
user_id: string
user_id?: string | null
```

### Variable Names
```typescript
// Before
const customerId = ...
const customer_id = ...

// After
const userId = ...
const user_id = ...
```

## Benefits

### 1. **Simplified Architecture**
- Single user identifier across all tables
- Clear relationship between users and their data
- Reduced cognitive load for developers

### 2. **Improved Performance**
- Direct joins on `user_id` instead of complex customer lookups
- Better index utilization
- Reduced query complexity

### 3. **Enhanced Security**
- RLS policies based on `auth.uid()` directly
- No need to lookup customer ID from user ID
- Simpler permission model

### 4. **Easier Maintenance**
- Consistent patterns across all code
- Single source of truth for user identification
- Reduced chance of bugs from ID confusion

### 5. **Future-Proofing**
- Aligns with Supabase auth best practices
- Easier to implement new user-related features
- Better integration with auth providers

## Rollback Plan

If issues arise, the migration can be rolled back:

1. **Database**: Restore from backup before migration
2. **Code**: Revert to previous commit
3. **Types**: Restore previous type definitions

## Testing Checklist

- [ ] User authentication works correctly
- [ ] Articles can be created and managed
- [ ] YouTube channels can be added and monitored
- [ ] Usage tracking functions properly
- [ ] Admin functions work for authorized users
- [ ] RLS policies enforce proper access control
- [ ] Real-time updates function correctly
- [ ] Billing and subscription features work
- [ ] Debug tools function properly
- [ ] Edge functions execute successfully

## Post-Migration Tasks

1. **Remove unused code**: Clean up any remaining `customer_id` references
2. **Update documentation**: Update API docs and internal documentation
3. **Performance testing**: Verify query performance improvements
4. **Security audit**: Confirm RLS policies work correctly
5. **User testing**: Test with real user scenarios

## Notes

- The `customers` table remains as a reference table for user metadata
- All user-specific data now references `auth.users(id)` directly
- The migration is designed to be safe and reversible
- Extensive testing is recommended before deploying to production

## Support

If issues arise during migration:
1. Check the migration logs for errors
2. Verify database schema changes applied correctly
3. Review application logs for authentication issues
4. Test with a small subset of users first
5. Have a rollback plan ready 