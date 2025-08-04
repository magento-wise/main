-- 🔍 COMPREHENSIVE PIPELINE VALIDATION SCRIPT
-- Run this in your Supabase SQL editor to validate your pipeline implementation

-- ============================================================================
-- PHASE 1: DATABASE SCHEMA VALIDATION
-- ============================================================================

-- 1.1: Check if all documented tables exist
SELECT 
    'TABLE EXISTENCE CHECK' as validation_type,
    table_name,
    CASE 
        WHEN table_name IN (
            'youtube_channels', 'youtube_videos', 'scan_log',
            'article_previews', 'articles', 'article_banners',
            'customers', 'user_prompt_overrides', 'platform_default_prompts',
            'user_banner_settings', 'banner_generation_prompts', 'published_posts'
        ) THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
    AND table_name IN (
        'youtube_channels', 'youtube_videos', 'scan_log',
        'article_previews', 'articles', 'article_banners',
        'customers', 'user_prompt_overrides', 'platform_default_prompts',
        'user_banner_settings', 'banner_generation_prompts', 'published_posts'
    )
ORDER BY table_name;

-- 1.2: Check for unexpected tables (not in documentation)
SELECT 
    'UNEXPECTED TABLES' as validation_type,
    table_name,
    '⚠️ NOT DOCUMENTED' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
    AND table_name NOT IN (
        'youtube_channels', 'youtube_videos', 'scan_log',
        'article_previews', 'articles', 'article_banners',
        'customers', 'user_prompt_overrides', 'platform_default_prompts',
        'user_banner_settings', 'banner_generation_prompts', 'published_posts',
        -- Known system tables
        'profiles', 'notifications', 'audit_log', 'ai_service_usage', 'ai_service_pricing',
        'owner_config', 'youtube_api_keys', 'processing_events', 'support_tickets',
        'token_transactions', 'transactions', 'seo_keywords', 'reviews',
        'platform_connections', 'queue_metrics', 'content_queue', 'system_config',
        'system_logs', 'client_monthly_usage', 'developer_accounts'
    )
ORDER BY table_name;

-- ============================================================================
-- PHASE 2: COLUMN VALIDATION
-- ============================================================================

-- 2.1: Check youtube_channels columns
SELECT 
    'YOUTUBE_CHANNELS COLUMNS' as validation_type,
    column_name,
    data_type,
    is_nullable,
    CASE 
        WHEN column_name IN ('channel_id', 'last_scanned_at', 'scan_priority', 'active_status', 'monitoring_enabled')
        THEN '✅ DOCUMENTED'
        ELSE '⚠️ EXTRA COLUMN'
    END as status
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2.2: Check article_previews columns
SELECT 
    'ARTICLE_PREVIEWS COLUMNS' as validation_type,
    column_name,
    data_type,
    is_nullable,
    CASE 
        WHEN column_name IN ('video_id', 'user_id', 'suggested_title', 'summary', 'strategic_fit', 'strategic_value', 'status', 'approved_at')
        THEN '✅ DOCUMENTED'
        ELSE '⚠️ EXTRA COLUMN'
    END as status
FROM information_schema.columns 
WHERE table_name = 'article_previews' AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2.3: Check articles columns
SELECT 
    'ARTICLES COLUMNS' as validation_type,
    column_name,
    data_type,
    is_nullable,
    CASE 
        WHEN column_name IN ('preview_id', 'user_id', 'title', 'content', 'status', 'workflow_stage', 'enhanced_by', 'published_at')
        THEN '✅ DOCUMENTED'
        ELSE '⚠️ EXTRA COLUMN'
    END as status
FROM information_schema.columns 
WHERE table_name = 'articles' AND table_schema = 'public'
ORDER BY ordinal_position;

-- ============================================================================
-- PHASE 3: STATUS VALUE VALIDATION
-- ============================================================================

-- 3.1: Check article_previews status values
SELECT 
    'ARTICLE_PREVIEWS STATUS' as validation_type,
    status,
    COUNT(*) as count,
    CASE 
        WHEN status IN ('pending', 'approved', 'rejected', 'processing', 'completed', 'failed')
        THEN '✅ DOCUMENTED'
        ELSE '❌ UNDOCUMENTED'
    END as status_validation
FROM article_previews 
GROUP BY status
ORDER BY count DESC;

-- 3.2: Check articles status values
SELECT 
    'ARTICLES STATUS' as validation_type,
    status,
    COUNT(*) as count,
    CASE 
        WHEN status IN ('queued', 'generating', 'awaiting_final_approval', 'published', 'rejected')
        THEN '✅ DOCUMENTED'
        ELSE '❌ UNDOCUMENTED'
    END as status_validation
FROM articles 
GROUP BY status
ORDER BY count DESC;

-- 3.3: Check articles workflow_stage values
SELECT 
    'ARTICLES WORKFLOW_STAGE' as validation_type,
    workflow_stage,
    COUNT(*) as count,
    CASE 
        WHEN workflow_stage IN ('queued_for_generation', 'generating', 'awaiting_enhancement', 'awaiting_banner', 'awaiting_final_approval', 'published', 'rejected')
        THEN '✅ EXPECTED'
        ELSE '⚠️ UNEXPECTED'
    END as stage_validation
FROM articles 
WHERE workflow_stage IS NOT NULL
GROUP BY workflow_stage
ORDER BY count DESC;

-- ============================================================================
-- PHASE 4: DATA FLOW VALIDATION
-- ============================================================================

-- 4.1: Check YouTube Discovery & Extraction (Stages 1-2)
SELECT 
    'STAGE 1-2: YOUTUBE DISCOVERY' as validation_type,
    COUNT(*) as total_channels,
    COUNT(*) FILTER (WHERE active_status = true) as active_channels,
    COUNT(*) FILTER (WHERE last_checked_at > NOW() - INTERVAL '24 hours') as recently_scanned,
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ CHANNELS EXIST'
        ELSE '❌ NO CHANNELS'
    END as status
FROM youtube_channels;

-- 4.2: Check Preview Generation (Stage 3)
SELECT 
    'STAGE 3: PREVIEW GENERATION' as validation_type,
    status,
    COUNT(*) as count,
    ROUND(AVG(EXTRACT(EPOCH FROM (NOW() - created_at))/3600), 2) as avg_hours_old
FROM article_previews 
GROUP BY status
ORDER BY count DESC;

-- 4.3: Check Article Pipeline (Stages 4-9)
SELECT 
    'STAGE 4-9: ARTICLE PIPELINE' as validation_type,
    COALESCE(workflow_stage, 'NULL') as workflow_stage,
    COALESCE(status, 'NULL') as status,
    COUNT(*) as count
FROM articles 
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 4.4: Check Publishing (Stages 11-12)
SELECT 
    'STAGE 11-12: PUBLISHING' as validation_type,
    COUNT(*) as total_articles,
    COUNT(*) FILTER (WHERE wordpress_post_id IS NOT NULL) as published_to_wp,
    COUNT(*) FILTER (WHERE published_at IS NOT NULL) as published_count,
    ROUND(
        CASE 
            WHEN COUNT(*) > 0 
            THEN (COUNT(*) FILTER (WHERE published_at IS NOT NULL)::NUMERIC / COUNT(*)::NUMERIC) * 100
            ELSE 0 
        END, 2
    ) as publish_rate_percent
FROM articles;

-- ============================================================================
-- PHASE 5: RELATIONSHIP INTEGRITY VALIDATION
-- ============================================================================

-- 5.1: Check preview -> article relationships
SELECT 
    'PREVIEW-ARTICLE RELATIONSHIPS' as validation_type,
    ap.status as preview_status,
    COALESCE(a.status, 'NO_ARTICLE') as article_status,
    COALESCE(a.workflow_stage, 'NO_ARTICLE') as workflow_stage,
    COUNT(*) as count
FROM article_previews ap
LEFT JOIN articles a ON ap.generation_article_id = a.id
WHERE ap.status = 'approved'
GROUP BY ap.status, a.status, a.workflow_stage
ORDER BY count DESC;

-- 5.2: Check article -> banner relationships
SELECT 
    'ARTICLE-BANNER RELATIONSHIPS' as validation_type,
    COUNT(DISTINCT a.id) as articles_with_banners,
    COUNT(ab.id) as total_banners,
    ROUND(
        CASE 
            WHEN COUNT(DISTINCT a.id) > 0 
            THEN (COUNT(DISTINCT CASE WHEN ab.id IS NOT NULL THEN a.id END)::NUMERIC / COUNT(DISTINCT a.id)::NUMERIC) * 100
            ELSE 0 
        END, 2
    ) as banner_coverage_percent
FROM articles a
LEFT JOIN article_banners ab ON a.id = ab.article_id
WHERE a.status IN ('awaiting_final_approval', 'published');

-- ============================================================================
-- PHASE 6: WORKFLOW STAGE VALIDATION
-- ============================================================================

-- 6.1: Check for invalid status combinations
SELECT 
    'INVALID STATUS COMBINATIONS' as validation_type,
    status,
    workflow_stage,
    COUNT(*) as count,
    CASE 
        WHEN (status = 'queued' AND workflow_stage = 'queued_for_generation') OR
             (status = 'generating' AND workflow_stage = 'queued_for_generation') OR
             (status = 'awaiting_final_approval' AND workflow_stage = 'awaiting_final_approval') OR
             (status = 'published' AND workflow_stage = 'published') OR
             (status = 'rejected' AND workflow_stage = 'rejected')
        THEN '✅ VALID'
        ELSE '❌ INVALID'
    END as combination_status
FROM articles
WHERE status IS NOT NULL AND workflow_stage IS NOT NULL
GROUP BY status, workflow_stage
ORDER BY count DESC;

-- 6.2: Check timestamp progression
SELECT 
    'TIMESTAMP PROGRESSION' as validation_type,
    id,
    created_at,
    enhanced_at,
    published_at,
    CASE 
        WHEN enhanced_at IS NOT NULL AND enhanced_at < created_at THEN '❌ Enhanced before created'
        WHEN published_at IS NOT NULL AND published_at < created_at THEN '❌ Published before created'
        WHEN published_at IS NOT NULL AND enhanced_at IS NOT NULL AND published_at < enhanced_at THEN '❌ Published before enhanced'
        ELSE '✅ Valid progression'
    END as validation_status
FROM articles 
WHERE created_at IS NOT NULL
    AND (enhanced_at IS NOT NULL OR published_at IS NOT NULL)
ORDER BY created_at DESC 
LIMIT 20;

-- ============================================================================
-- PHASE 7: PERFORMANCE & HEALTH VALIDATION
-- ============================================================================

-- 7.1: Check processing times
SELECT 
    'PROCESSING TIMES' as validation_type,
    'Preview Generation' as stage,
    ROUND(AVG(EXTRACT(EPOCH FROM (updated_at - created_at))/60), 2) as avg_minutes
FROM article_previews 
WHERE status = 'completed'

UNION ALL

SELECT 
    'PROCESSING TIMES' as validation_type,
    'Article Generation' as stage,
    ROUND(AVG(EXTRACT(EPOCH FROM (enhanced_at - created_at))/60), 2) as avg_minutes
FROM articles 
WHERE enhanced_at IS NOT NULL

UNION ALL

SELECT 
    'PROCESSING TIMES' as validation_type,
    'Total Pipeline' as stage,
    ROUND(AVG(EXTRACT(EPOCH FROM (published_at - created_at))/60), 2) as avg_minutes
FROM articles 
WHERE published_at IS NOT NULL;

-- 7.2: Find stuck items
SELECT 
    'STUCK ITEMS' as validation_type,
    'Old Pending Previews' as issue,
    COUNT(*) as count,
    '❌ NEEDS ATTENTION' as status
FROM article_previews 
WHERE status = 'pending' AND created_at < NOW() - INTERVAL '7 days'

UNION ALL

SELECT 
    'STUCK ITEMS' as validation_type,
    'Articles Stuck Generating' as issue,
    COUNT(*) as count,
    CASE WHEN COUNT(*) > 0 THEN '❌ NEEDS ATTENTION' ELSE '✅ OK' END as status
FROM articles 
WHERE status = 'generating' AND created_at < NOW() - INTERVAL '2 hours'

UNION ALL

SELECT 
    'STUCK ITEMS' as validation_type,
    'Old Awaiting Approval' as issue,
    COUNT(*) as count,
    CASE WHEN COUNT(*) > 0 THEN '⚠️ REVIEW NEEDED' ELSE '✅ OK' END as status
FROM articles 
WHERE status = 'awaiting_final_approval' AND enhanced_at < NOW() - INTERVAL '7 days';

-- ============================================================================
-- PHASE 8: SUMMARY REPORT
-- ============================================================================

-- 8.1: Pipeline health summary
SELECT 
    'PIPELINE HEALTH SUMMARY' as validation_type,
    'Total Channels' as metric,
    COUNT(*)::TEXT as value
FROM youtube_channels

UNION ALL

SELECT 
    'PIPELINE HEALTH SUMMARY' as validation_type,
    'Active Channels' as metric,
    COUNT(*)::TEXT as value
FROM youtube_channels 
WHERE active_status = true

UNION ALL

SELECT 
    'PIPELINE HEALTH SUMMARY' as validation_type,
    'Total Previews' as metric,
    COUNT(*)::TEXT as value
FROM article_previews

UNION ALL

SELECT 
    'PIPELINE HEALTH SUMMARY' as validation_type,
    'Approved Previews' as metric,
    COUNT(*)::TEXT as value
FROM article_previews 
WHERE status = 'approved'

UNION ALL

SELECT 
    'PIPELINE HEALTH SUMMARY' as validation_type,
    'Total Articles' as metric,
    COUNT(*)::TEXT as value
FROM articles

UNION ALL

SELECT 
    'PIPELINE HEALTH SUMMARY' as validation_type,
    'Published Articles' as metric,
    COUNT(*)::TEXT as value
FROM articles 
WHERE status = 'published'

UNION ALL

SELECT 
    'PIPELINE HEALTH SUMMARY' as validation_type,
    'Success Rate' as metric,
    ROUND(
        CASE 
            WHEN COUNT(*) > 0 
            THEN (COUNT(*) FILTER (WHERE status = 'published')::NUMERIC / COUNT(*)::NUMERIC) * 100
            ELSE 0 
        END, 2
    )::TEXT || '%' as value
FROM articles;

-- ============================================================================
-- VALIDATION COMPLETE
-- ============================================================================

SELECT 
    '🎯 VALIDATION COMPLETE' as message,
    'Review results above to identify discrepancies' as next_steps,
    NOW() as completed_at;