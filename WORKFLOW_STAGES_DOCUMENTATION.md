# Article Workflow Stages Documentation

Based on the current codebase analysis, here's the complete workflow stages, functions, tables, and fields:

## Workflow Stages Overview

| Stage | Description | Status Values | Next Stage |
|-------|-------------|---------------|------------|
| `pending` (article_previews) | Initial preview state | `pending`, `approved`, `rejected` | `queued_for_generation` |
| `queued_for_generation` | Article created, waiting for content generation | `pending`, `generating`, `failed` | `generating_full_article` |
| `generating_full_article` | AI is actively generating article content | `generating`, `ready_for_review`, `failed` | `awaiting_final_approval` |
| `awaiting_final_approval` | Article generated, waiting for user review | `pending`, `approved`, `rejected` | `queued_for_publishing` |
| `queued_for_publishing` | Approved for publishing, waiting for publication | `pending`, `publishing`, `failed` | `published` |
| `published` | Article successfully published | `published`, `failed` | End state |
| `generation_failed` | Article generation failed | `generation_failed` | Can retry to `queued_for_generation` |

## Stage 1: New Suggestions (article_previews table)

### Table: `article_previews`
| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Primary key |
| `user_id` | UUID | User who owns the preview |
| `video_id` | String | YouTube video ID |
| `video_title` | String | Original YouTube video title |
| `suggested_title` | String | AI-suggested article title |
| `summary` | Text | Article summary |
| `strategic_fit` | Text | How it fits user's strategy |
| `strategic_value` | Text | Value proposition |
| `status` | String | `pending`, `approved`, `rejected` |
| `created_at` | Timestamp | When preview was created |
| `approved_at` | Timestamp | When preview was approved |
| `generation_article_id` | UUID | Link to created article |
| `moved_to_generation_at` | Timestamp | When moved to generation |

### Functions Called:
- **Component**: `NewSuggestionsTab.tsx`
- **Approval Function**: `ApprovalService.approvePreview()`
- **Database Function**: `approve_preview_unified(p_preview_id, p_source, p_session_id)`
- **Edge Function**: None (handled by database function)

### User Actions:
- **Approve**: Moves to `queued_for_generation` stage
- **Reject**: Sets status to `rejected`, moves to trash

## Stage 2: Queued for Generation (articles table)

### Table: `articles`
| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Primary key |
| `user_id` | UUID | User who owns the article |
| `preview_id` | UUID | Link to original preview |
| `title` | String | Article title |
| `video_id` | String | YouTube video ID |
| `workflow_stage` | String | `queued_for_generation` |
| `status` | String | `pending`, `generating`, `failed` |
| `queued_for_generation_at` | Timestamp | When queued |
| `content` | Text | Article content (null at this stage) |
| `priority` | String | `low`, `normal`, `high`, `urgent` |

### Functions Called:
- **Database Trigger**: `trigger_article_generation()` (auto-triggered on insert/update)
- **Edge Function**: `generate-full-article` (called by trigger)
- **Fallback Function**: `unified-article-generation`

### Automatic Processing:
- Database trigger automatically calls Edge Function when article enters this stage
- No user action required - fully automated

## Stage 3: Generating Full Article (articles table)

### Table: `articles` (same table, different stage)
| Field | Type | Description |
|-------|------|-------------|
| `workflow_stage` | String | `generating_full_article` |
| `status` | String | `generating`, `ready_for_review`, `failed` |
| `content` | Text | Being populated by AI |
| `full_article_generated_at` | Timestamp | When generation completed |
| `analytics_data` | JSONB | Word count, quality score, AI provider |

### Functions Called:
- **Edge Function**: `generate-full-article` (active processing)
- **AI APIs**: OpenAI, Anthropic (via user's API keys or fallback)
- **Prompt System**: Uses prompts from `platform_default_prompts` table

### Processing Details:
- Fetches user's custom instructions from `user_prompt_overrides`
- Uses user's strategy settings from `customers.strategy_settings`
- Calls AI APIs with fallback system
- Updates article with generated content

## Stage 4: Awaiting Final Approval (articles table)

### Table: `articles` (same table, different stage)
| Field | Type | Description |
|-------|------|-------------|
| `workflow_stage` | String | `awaiting_final_approval` |
| `status` | String | `pending`, `approved`, `rejected` |
| `content` | Text | Complete article content |
| `excerpt` | String | Article excerpt |
| `analytics_data` | JSONB | Generation metrics |

### Functions Called:
- **Component**: Final approval interface (not yet implemented in current codebase)
- **Approval Function**: TBD (similar to preview approval)

### User Actions:
- **Approve**: Moves to `queued_for_publishing`
- **Reject**: Can regenerate or delete
- **Edit**: User can modify content before approval

## Stage 5: Queued for Publishing (articles table)

### Table: `articles` (same table, different stage)
| Field | Type | Description |
|-------|------|-------------|
| `workflow_stage` | String | `queued_for_publishing` |
| `status` | String | `pending`, `publishing`, `failed` |
| `scheduled_publish_at` | Timestamp | When to publish |
| `publish_settings` | JSONB | Publishing configuration |

### Functions Called:
- **Edge Function**: `publish-to-wordpress` (or other publishing functions)
- **Publishing Service**: Handles WordPress, social media, etc.

## Stage 6: Published (articles table)

### Table: `articles` (same table, final stage)
| Field | Type | Description |
|-------|------|-------------|
| `workflow_stage` | String | `published` |
| `status` | String | `published`, `failed` |
| `published_at` | Timestamp | When published |
| `published_url` | String | URL of published article |
| `publishing_analytics` | JSONB | Publishing metrics |

## Error/Failure Stages

### Generation Failed
| Field | Type | Description |
|-------|------|-------------|
| `workflow_stage` | String | `generation_failed` |
| `status` | String | `generation_failed` |
| `error_message` | Text | Failure reason |
| `retry_count` | Integer | Number of retry attempts |

### Recovery Functions:
- **Edge Function**: `fix-stuck-articles`
- **Edge Function**: `emergency-article-generator`
- **SQL Scripts**: Various fix-*.sql scripts

## Supporting Tables

### `approval_audit`
Tracks all approval operations with comprehensive logging.

### `approval_locks`
Prevents race conditions during approval processing.

### `user_prompt_overrides`
Stores custom user instructions for article generation.

### `platform_default_prompts`
System prompts used by AI generation (Claude enhancement prompts).

### `ai_service_usage`
Logs AI API usage for analytics and billing.

## Key Edge Functions

| Function | Purpose | Triggers |
|----------|---------|----------|
| `generate-full-article` | Main article generation | Database trigger on `queued_for_generation` |
| `unified-article-generation` | Fallback article generation | Manual or retry scenarios |
| `publish-to-wordpress` | WordPress publishing | User approval for publishing |
| `fix-stuck-articles` | Recovery for failed articles | Manual or cron job |
| `auto-fix-stuck-articles` | Automated recovery | Cron job |

## Current Implementation Status

✅ **Fully Implemented:**
- Stage 1: New Suggestions (NewSuggestionsTab.tsx)
- Stage 2: Queued for Generation (Database triggers)
- Stage 3: Generating Full Article (generate-full-article Edge Function)

🚧 **Partially Implemented:**
- Stage 4: Awaiting Final Approval (Backend ready, UI needs work)
- Stage 5: Queued for Publishing (Basic structure exists)
- Stage 6: Published (Publishing functions exist)

⚠️ **Known Issues:**
- Some components still reference old `customer_id` instead of `user_id`
- Error handling could be improved in Edge Functions
- Need better UI for final approval stage

This documentation reflects the current state of the codebase as of the latest analysis.