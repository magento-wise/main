-- DELETE ALL ARTICLES FOR yacov@ygl.co.il - COMPREHENSIVE CLEANUP
-- This migration removes ALL articles for yacov@ygl.co.il regardless of workflow stage

DO $$
DECLARE
    target_user_id UUID;
    target_customer_id UUID;
    articles_deleted INTEGER := 0;
    previews_deleted INTEGER := 0;
    processing_deleted INTEGER := 0;
    publishing_deleted INTEGER := 0;
    queue_deleted INTEGER := 0;
    events_deleted INTEGER := 0;
    logs_deleted INTEGER := 0;
    audit_deleted INTEGER := 0;
    enhancement_deleted INTEGER := 0;
    usage_deleted INTEGER := 0;
    videos_deleted INTEGER := 0;
BEGIN
    -- Get user_id and customer_id for yacov@ygl.co.il
    SELECT id INTO target_user_id FROM auth.users WHERE email = 'yacov@ygl.co.il';
    SELECT id INTO target_customer_id FROM customers WHERE user_id = target_user_id;
    
    RAISE NOTICE '🧹 Starting comprehensive cleanup for yacov@ygl.co.il';
    RAISE NOTICE 'User ID: %, Customer ID: %', target_user_id, target_customer_id;
    
    -- Log initial counts
    SELECT COUNT(*) INTO articles_deleted FROM articles WHERE user_id = target_user_id;
    RAISE NOTICE '📊 Initial articles count for yacov@ygl.co.il: %', articles_deleted;
    
    -- DELETE ALL ARTICLES (all workflow stages)
    DELETE FROM articles WHERE user_id = target_user_id;
    GET DIAGNOSTICS articles_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % articles', articles_deleted;
    
    -- DELETE ALL ARTICLE PREVIEWS
    DELETE FROM article_previews WHERE user_id = target_user_id;
    GET DIAGNOSTICS previews_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % article previews', previews_deleted;
    
    -- DELETE ALL PROCESSING RECORDS
    DELETE FROM processing WHERE user_id = target_user_id;
    GET DIAGNOSTICS processing_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % processing records', processing_deleted;
    
    -- DELETE ALL PUBLISHING QUEUE
    DELETE FROM publishing_queue WHERE user_id = target_user_id;
    GET DIAGNOSTICS publishing_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % publishing queue records', publishing_deleted;
    
    -- DELETE ALL ARTICLE QUEUE
    DELETE FROM article_queue WHERE user_id = target_user_id;
    GET DIAGNOSTICS queue_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % article queue records', queue_deleted;
    
    -- DELETE ALL PROCESSING EVENTS
    DELETE FROM processing_events WHERE user_id = target_user_id;
    GET DIAGNOSTICS events_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % processing events', events_deleted;
    
    -- DELETE ALL HISTORICAL PROCESSING LOGS
    DELETE FROM historical_processing_log WHERE user_id = target_user_id;
    GET DIAGNOSTICS logs_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % historical processing logs', logs_deleted;
    
    -- DELETE ALL APPROVAL AUDIT LOGS
    DELETE FROM approval_audit_log WHERE user_id = target_user_id;
    GET DIAGNOSTICS audit_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % approval audit logs', audit_deleted;
    
    -- DELETE ALL ENHANCEMENT LOGS
    DELETE FROM enhancement_log WHERE user_id = target_user_id;
    GET DIAGNOSTICS enhancement_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % enhancement logs', enhancement_deleted;
    
    -- DELETE ALL AI SERVICE USAGE
    DELETE FROM ai_service_usage WHERE user_id = target_user_id;
    GET DIAGNOSTICS usage_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % AI service usage records', usage_deleted;
    
    -- DELETE ALL YOUTUBE VIDEOS
    DELETE FROM youtube_videos WHERE user_id = target_user_id;
    GET DIAGNOSTICS videos_deleted = ROW_COUNT;
    RAISE NOTICE '🗑️ Deleted % YouTube videos', videos_deleted;
    
    -- RESET YOUTUBE CHANNELS PROCESSING STATS
    UPDATE youtube_channels 
    SET 
        articles_generated = 0,
        last_check_articles_count = 0,
        last_video_processed = NULL,
        next_scan_at = NULL,
        last_checked_at = NULL,
        is_scanning = false,
        scan_started_at = NULL,
        scan_completed_at = NULL,
        retry_attempts = 0,
        next_retry_at = NULL,
        last_monitoring_error = NULL,
        metadata = jsonb_set(
            COALESCE(metadata, '{}'::jsonb),
            '{historical_processing}',
            '{"status": "idle", "processed_videos": 0, "total_videos": 0}'::jsonb
        )
    WHERE customer_id = target_customer_id;
    
    RAISE NOTICE '🔄 Reset YouTube channels processing stats';
    
    -- FINAL VERIFICATION
    RAISE NOTICE '✅ CLEANUP COMPLETED';
    RAISE NOTICE '📊 SUMMARY:';
    RAISE NOTICE '   Articles deleted: %', articles_deleted;
    RAISE NOTICE '   Previews deleted: %', previews_deleted;
    RAISE NOTICE '   Processing records deleted: %', processing_deleted;
    RAISE NOTICE '   Publishing queue deleted: %', publishing_deleted;
    RAISE NOTICE '   Article queue deleted: %', queue_deleted;
    RAISE NOTICE '   Processing events deleted: %', events_deleted;
    RAISE NOTICE '   Historical logs deleted: %', logs_deleted;
    RAISE NOTICE '   Audit logs deleted: %', audit_deleted;
    RAISE NOTICE '   Enhancement logs deleted: %', enhancement_deleted;
    RAISE NOTICE '   AI usage deleted: %', usage_deleted;
    RAISE NOTICE '   YouTube videos deleted: %', videos_deleted;
    
END $$;

-- VERIFICATION QUERIES
-- Check that all articles are gone
SELECT 
    'yacov_articles_remaining' as check_type,
    COUNT(*) as count
FROM articles a
JOIN auth.users u ON a.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_previews_remaining' as check_type,
    COUNT(*) as count
FROM article_previews ap
JOIN auth.users u ON ap.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_processing_remaining' as check_type,
    COUNT(*) as count
FROM processing p
JOIN auth.users u ON p.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_publishing_queue_remaining' as check_type,
    COUNT(*) as count
FROM publishing_queue pq
JOIN auth.users u ON pq.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_article_queue_remaining' as check_type,
    COUNT(*) as count
FROM article_queue aq
JOIN auth.users u ON aq.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_processing_events_remaining' as check_type,
    COUNT(*) as count
FROM processing_events pe
JOIN auth.users u ON pe.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_historical_logs_remaining' as check_type,
    COUNT(*) as count
FROM historical_processing_log hpl
JOIN auth.users u ON hpl.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_approval_audit_remaining' as check_type,
    COUNT(*) as count
FROM approval_audit_log aal
JOIN auth.users u ON aal.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_enhancement_logs_remaining' as check_type,
    COUNT(*) as count
FROM enhancement_log el
JOIN auth.users u ON el.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_ai_usage_remaining' as check_type,
    COUNT(*) as count
FROM ai_service_usage asu
JOIN auth.users u ON asu.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'yacov_youtube_videos_remaining' as check_type,
    COUNT(*) as count
FROM youtube_videos yv
JOIN auth.users u ON yv.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il';

-- Show total counts for comparison
SELECT 
    'total_articles_system' as check_type,
    COUNT(*) as count
FROM articles

UNION ALL

SELECT 
    'total_previews_system' as check_type,
    COUNT(*) as count
FROM article_previews

UNION ALL

SELECT 
    'total_processing_system' as check_type,
    COUNT(*) as count
FROM processing

UNION ALL

SELECT 
    'total_publishing_queue_system' as check_type,
    COUNT(*) as count
FROM publishing_queue; 