# Database Schema & Workflow Overview

## 1. USER MANAGEMENT & AUTHENTICATION

### Tables
- **`profiles`** - User profile information
- **`customers`** - Customer business data and settings
- **`owner_config`** - System owner configuration
- **`user_privileges`** - User permission system
- **`developer_accounts`** - Developer access management

### Related Functions
- `handle_new_user()` - Auto-creates profile on signup
- `handle_new_customer()` - Auto-creates customer record
- `is_owner()` - Checks if user is system owner
- `user_has_privilege()` - Permission checking
- `get_user_privileges()` - Retrieve user permissions

### Workflows
- User signup → Auto profile creation → Customer record creation

---

## 2. YOUTUBE & CHANNEL MANAGEMENT

### Tables
- **`youtube_channels`** - Channel information and metadata
- **`channel_preferences`** - User channel-specific settings
- **`youtube_api_keys`** - User YouTube API keys (DEPRECATED)
- **`user_api_keys`** - Unified API key storage
- **`api_key_validations`** - API key validation tracking
- **`youtube_duration_settings`** - Video duration filtering settings

### Related Functions
- `update_system_health_check()` - Updates global monitoring status
- `update_api_key_validations_updated_at()` - Validation tracking
- `update_youtube_duration_settings_updated_at()` - Settings updates

### Cron Jobs
- **Daily API Key Validation** (3:00 AM UTC) - Validates all YouTube API keys
- **YouTube Quota Reset** - Resets daily quotas

### Edge Functions
- `extract-channel-avatar` - Downloads channel avatars
- `extract-youtube-channel` - Extracts channel metadata
- `validate-youtube-channel` - Validates channel access
- `youtube-monitor` - Main monitoring function
- `reset-youtube-quotas` - Quota management

---

## 3. ARTICLE & CONTENT MANAGEMENT

### Tables
- **`videos`** - Video metadata and transcripts
- **`article_previews`** - Generated article previews
- **`articles`** - Full articles with workflow stages
- **`article_banners`** - Generated banners for articles
- **`content_queue`** - Processing queue management
- **`processing_events`** - Real-time processing updates
- **`publishing_queue`** - Article publishing workflow

### Related Functions
- `move_approved_preview_to_generation()` - Moves previews to article generation
- `approve_preview_safely()` - Safe preview approval with conflict handling
- `trigger_article_generation()` - Triggers article generation process
- `handle_article_workflow_progression()` - Manages article lifecycle
- `trigger_banner_generation()` - Auto-triggers banner creation
- `move_to_publishing_queue()` - Adds articles to publishing queue
- `sync_article_featured_image()` - Syncs banner with article
- `set_featured_banner()` - Sets article's featured banner
- `get_article_featured_image()` - Retrieves article banner
- `calculate_next_publish_date()` - Calculates publishing schedule
- `update_next_publish_date()` - Updates publishing schedule

### Edge Functions
- `process-historical-videos` - Processes old videos in batches
- `unified-article-generation` - Generates full articles
- `generate-articles` - Article generation workflow
- `auto-banner-generation` - Automated banner creation
- `publish-to-wordpress` - WordPress publishing

### Workflow Stages
1. **Video Discovery** → `videos` table
2. **Preview Generation** → `article_previews` (status: pending)
3. **Preview Approval** → Move to `articles` (workflow_stage: queued_for_generation)
4. **Article Generation** → Content added (workflow_stage: awaiting_final_approval)
5. **Final Approval** → (workflow_stage: awaiting_banner_approval)
6. **Banner Generation** → `article_banners` created (workflow_stage: publishing)
7. **Publishing** → `publishing_queue` → WordPress

---

## 4. AI SERVICES & PROCESSING

### Tables
- **`ai_service_usage`** - AI service consumption tracking
- **`ai_service_pricing`** - Cost management for AI services
- **`user_generation_stats`** - User generation limits tracking
- **`daily_banner_previews`** - Daily preview limits
- **`banner_generation_prompts`** - Custom banner prompts
- **`platform_default_prompts`** - System default prompts
- **`user_prompt_overrides`** - User custom prompts
- **`banner_test_results`** - Banner testing results
- **`banner_analytics`** - Banner generation analytics

### Related Functions
- `check_user_generation_limits()` - Enforces generation limits
- `check_daily_preview_limit()` - Daily preview checking
- `increment_preview_usage()` - Tracks preview usage
- `get_user_token_stats()` - Token usage statistics

### Edge Functions
- `validate-custom-prompts` - Validates user prompts
- `test-api-validation` - Tests API connections

---

## 5. PLATFORM INTEGRATIONS

### Tables
- **`platform_connections`** - External platform connections
- **`user_wp_credentials`** - WordPress credentials
- **`domain_ownership`** - Domain verification

### Edge Functions
- `wp-credentials-helpers` - WordPress integration helpers

---

## 6. SYSTEM ADMINISTRATION

### Tables
- **`limit_templates`** - User limit templates
- **`user_limit_overrides`** - Custom user limits
- **`system_controls`** - Global system settings
- **`system_config`** - System configuration
- **`audit_log`** - System audit trail
- **`admin_action_logs`** - Admin activity tracking
- **`abuse_logs`** - Abuse reporting and tracking

### Related Functions
- `log_audit_action()` - Logs system actions
- `calculate_business_priority_score()` - Priority scoring
- `update_queue_positions()` - Queue management
- `trigger_update_queue_priority()` - Auto-priority updates

### Edge Functions
- `check-user-access` - Access control
- `impersonate-user` - Admin user impersonation
- `delete-user` - User deletion
- `system-cleanup-manager` - System maintenance

---

## 7. EMAIL & NOTIFICATIONS

### Tables
- **`notifications`** - In-app notifications
- **`email_templates`** - Email template management
- **`email_configuration`** - Email system settings
- **`email_statistics`** - Email performance tracking
- **`email_activity_log`** - Email delivery tracking

### Related Functions
- `create_preview_notification()` - Auto-creates preview notifications

### Edge Functions
- `send-auth-email` - Authentication emails
- `send-test-email` - Email testing

---

## 8. ANALYTICS & MONITORING

### Tables
- **`historical_processing_log`** - Historical processing tracking
- **`ai_tools_sync_log`** - AI tools synchronization logs

### Edge Functions
- `master-sync-system` - System synchronization
- `sync-ai-tools` - AI tools integration
- `progress-tracker` - Processing progress tracking

---

## 9. FINANCIAL & TOKENS

### Tables
- **`token_transactions`** - Token usage transactions
- **`transactions`** - Financial transactions

### Related Functions
- `update_profile_token_balance()` - Updates user token balance
- `process_payment()` - Payment processing

---

## 10. SUPPORT & TICKETS

### Tables
- **`support_tickets`** - Customer support system

### Related Functions
- `generate_ticket_number()` - Auto-generates ticket numbers
- `set_ticket_number()` - Sets ticket numbers on creation

---

## 11. VIEWS & ANALYTICS

### Views
- **`articles_with_video_info`** - Combined article and video data

### Related Functions
- `validate_article_preview_consistency()` - Data integrity checking

---

## CRITICAL WORKFLOWS

### YouTube Monitoring Workflow
1. **Channel Setup** → `youtube_channels` table
2. **API Key Validation** → `api_key_validations` 
3. **Video Discovery** → `videos` table populated
4. **Preview Generation** → `article_previews` created
5. **User Approval** → Article generation triggered
6. **Content Creation** → Full workflow to publishing

### Banner Generation Workflow
1. **Article Approved** → `workflow_stage: awaiting_banner_approval`
2. **Auto-trigger** → `trigger_banner_generation()` function
3. **Banner Creation** → `article_banners` table
4. **Sync Process** → `sync_article_featured_image()` updates article
5. **Publishing Ready** → `workflow_stage: publishing`

### Token & Limits System
1. **Usage Tracking** → `ai_service_usage` table
2. **Limit Checking** → `check_user_generation_limits()`
3. **Token Management** → `token_transactions` + balance updates
4. **Daily Limits** → `daily_banner_previews` tracking

---

## MISSING PIECES IDENTIFIED

### Missing Column Issue
- **`article_previews.channel_name`** - Column missing, causing preview creation failures

### Potential Improvements Needed
1. **YouTube Quota Management** - Better quota tracking per API key
2. **Error Recovery** - Retry mechanisms for failed processing
3. **Data Consistency** - Regular integrity checks
4. **Performance Monitoring** - Processing time optimization

---

## SYSTEM HEALTH DEPENDENCIES

### Critical Dependencies
1. **YouTube API Keys** - Must be valid and have quota
2. **OpenAI API** - For article and banner generation
3. **Database Functions** - All triggers must work properly
4. **Edge Functions** - Must be deployed and accessible
5. **Cron Jobs** - Scheduled tasks must run successfully

### Health Check Points
- API key validation status
- Processing queue health
- Error rates in logs
- Token balance sufficiency
- Workflow stage progression