-- FORCE CLEANUP: Remove ALL articles and related data for yacov@ygl.co.il
-- This is a more aggressive cleanup to ensure no articles remain

DO $$
DECLARE
    target_user_id UUID;
    target_customer_id UUID;
    articles_count INTEGER;
    previews_count INTEGER;
    processing_count INTEGER;
    publishing_count INTEGER;
BEGIN
    -- Get the user_id for yacov@ygl.co.il
    SELECT id INTO target_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il';
    
    -- Get the customer_id for this user
    SELECT id INTO target_customer_id 
    FROM customers 
    WHERE user_id = target_user_id;
    
    -- Log initial counts
    SELECT COUNT(*) INTO articles_count FROM articles WHERE user_id = target_user_id;
    SELECT COUNT(*) INTO previews_count FROM article_previews WHERE user_id = target_user_id;
    SELECT COUNT(*) INTO processing_count FROM processing WHERE user_id = target_user_id;
    SELECT COUNT(*) INTO publishing_count FROM publishing_queue WHERE user_id = target_user_id;
    
    RAISE NOTICE 'BEFORE CLEANUP - Articles: %, Previews: %, Processing: %, Publishing: %', 
        articles_count, previews_count, processing_count, publishing_count;
    
    -- Only proceed if we found the user
    IF target_user_id IS NOT NULL AND target_customer_id IS NOT NULL THEN
        
        -- FORCE DELETE ALL articles (bypass RLS if needed)
        DELETE FROM articles 
        WHERE user_id = target_user_id 
        OR customer_id = target_customer_id;
        
        -- FORCE DELETE ALL article previews
        DELETE FROM article_previews 
        WHERE user_id = target_user_id;
        
        -- FORCE DELETE ALL processing records
        DELETE FROM processing 
        WHERE user_id = target_user_id;
        
        -- FORCE DELETE ALL publishing queue items
        DELETE FROM publishing_queue 
        WHERE user_id = target_user_id;
        
        -- FORCE DELETE ALL processing events
        DELETE FROM processing_events 
        WHERE customer_id = target_customer_id;
        
        -- FORCE DELETE ALL historical processing logs
        DELETE FROM historical_processing_log 
        WHERE user_id = target_user_id;
        
        -- FORCE DELETE ALL approval audit logs
        DELETE FROM approval_audit_log 
        WHERE user_id = target_user_id;
        
        -- FORCE DELETE ALL enhancement logs
        DELETE FROM enhancement_log 
        WHERE user_id = target_user_id;
        
        -- FORCE DELETE ALL AI service usage
        DELETE FROM ai_service_usage 
        WHERE user_id = target_user_id;
        
        -- FORCE DELETE ALL article queue items
        DELETE FROM article_queue 
        WHERE channel_id IN (
            SELECT id FROM youtube_channels WHERE user_id = target_user_id
        );
        
        -- FORCE DELETE ALL youtube videos
        DELETE FROM youtube_videos 
        WHERE channel_id IN (
            SELECT id FROM youtube_channels WHERE user_id = target_user_id
        );
        
        -- Reset ALL youtube channels processing stats
        UPDATE youtube_channels 
        SET 
            articles_generated = 0,
            last_check_articles_count = 0,
            last_video_processed = NULL,
            next_scan_at = NOW() + INTERVAL '12 hours',
            last_checked_at = NULL,
            is_scanning = FALSE,
            scan_started_at = NULL,
            scan_completed_at = NULL,
            retry_attempts = 0,
            next_retry_at = NULL,
            last_monitoring_error = NULL,
            updated_at = NOW()
        WHERE user_id = target_user_id;
        
        -- Log final counts
        SELECT COUNT(*) INTO articles_count FROM articles WHERE user_id = target_user_id;
        SELECT COUNT(*) INTO previews_count FROM article_previews WHERE user_id = target_user_id;
        SELECT COUNT(*) INTO processing_count FROM processing WHERE user_id = target_user_id;
        SELECT COUNT(*) INTO publishing_count FROM publishing_queue WHERE user_id = target_user_id;
        
        RAISE NOTICE 'AFTER CLEANUP - Articles: %, Previews: %, Processing: %, Publishing: %', 
            articles_count, previews_count, processing_count, publishing_count;
        
        RAISE NOTICE '✅ FORCE CLEANUP COMPLETED for user yacov@ygl.co.il (user_id: %, customer_id: %)', target_user_id, target_customer_id;
        
    ELSE
        RAISE NOTICE '❌ User yacov@ygl.co.il not found or no customer record exists';
    END IF;
END $$;

-- VERIFICATION: Show all remaining data for yacov@ygl.co.il
SELECT 
    'articles' as table_name,
    COUNT(*) as remaining_count
FROM articles a
JOIN auth.users u ON a.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'article_previews' as table_name,
    COUNT(*) as remaining_count
FROM article_previews ap
JOIN auth.users u ON ap.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'processing' as table_name,
    COUNT(*) as remaining_count
FROM processing p
JOIN auth.users u ON p.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'publishing_queue' as table_name,
    COUNT(*) as remaining_count
FROM publishing_queue pq
JOIN auth.users u ON pq.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'processing_events' as table_name,
    COUNT(*) as remaining_count
FROM processing_events pe
JOIN customers c ON pe.customer_id = c.id
JOIN auth.users u ON c.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'youtube_channels' as table_name,
    COUNT(*) as remaining_count
FROM youtube_channels yc
JOIN auth.users u ON yc.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'youtube_videos' as table_name,
    COUNT(*) as remaining_count
FROM youtube_videos yv
JOIN youtube_channels yc ON yv.channel_id = yc.id
JOIN auth.users u ON yc.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il';

-- SHOW ALL ARTICLES FOR DEBUGGING (should be 0)
SELECT 
    a.id,
    a.title,
    a.workflow_stage,
    a.status,
    a.created_at,
    u.email as user_email
FROM articles a
JOIN auth.users u ON a.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'
ORDER BY a.created_at DESC; 