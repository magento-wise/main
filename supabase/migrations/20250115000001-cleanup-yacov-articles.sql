-- Cleanup all articles and article history for yacov@ygl.co.il user
-- This allows testing of article processing stages from scratch

-- First, get the user_id for yacov@ygl.co.il
DO $$
DECLARE
    target_user_id UUID;
    target_customer_id UUID;
BEGIN
    -- Get the user_id for yacov@ygl.co.il
    SELECT id INTO target_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il';
    
    -- Get the customer_id for this user
    SELECT id INTO target_customer_id 
    FROM customers 
    WHERE user_id = target_user_id;
    
    -- Only proceed if we found the user
    IF target_user_id IS NOT NULL AND target_customer_id IS NOT NULL THEN
        
        -- Clean up articles table
        DELETE FROM articles 
        WHERE customer_id = target_customer_id;
        
        -- Clean up article_previews table
        DELETE FROM article_previews 
        WHERE user_id = target_user_id;
        
        -- Clean up processing_events table
        DELETE FROM processing_events 
        WHERE customer_id = target_customer_id;
        
        -- Clean up the new processing table
        DELETE FROM processing 
        WHERE user_id = target_user_id;
        
        -- Clean up historical_processing_log
        DELETE FROM historical_processing_log 
        WHERE user_id = target_user_id;
        
        -- Clean up approval_audit_log
        DELETE FROM approval_audit_log 
        WHERE user_id = target_user_id;
        
        -- Clean up enhancement_log
        DELETE FROM enhancement_log 
        WHERE user_id = target_user_id;
        
        -- Clean up ai_service_usage
        DELETE FROM ai_service_usage 
        WHERE user_id = target_user_id;
        
        -- Clean up publishing_queue
        DELETE FROM publishing_queue 
        WHERE user_id = target_user_id;
        
        -- Clean up article_queue
        DELETE FROM article_queue 
        WHERE channel_id IN (
            SELECT id FROM youtube_channels WHERE user_id = target_user_id
        );
        
        -- Clean up youtube_videos (but keep the channels)
        DELETE FROM youtube_videos 
        WHERE channel_id IN (
            SELECT id FROM youtube_channels WHERE user_id = target_user_id
        );
        
        -- Reset youtube_channels processing stats (but keep the channels)
        UPDATE youtube_channels 
        SET 
            articles_generated = 0,
            last_check_articles_count = 0,
            last_video_processed = NULL,
            updated_at = NOW()
        WHERE user_id = target_user_id;
        
        -- Log the cleanup
        RAISE NOTICE 'Cleaned up all article data for user yacov@ygl.co.il (user_id: %, customer_id: %)', target_user_id, target_customer_id;
        
    ELSE
        RAISE NOTICE 'User yacov@ygl.co.il not found or no customer record exists';
    END IF;
END $$;

-- Verify cleanup by showing counts
SELECT 
    'articles' as table_name,
    COUNT(*) as remaining_count
FROM articles a
JOIN customers c ON a.customer_id = c.id
WHERE c.user_id IN (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')

UNION ALL

SELECT 
    'article_previews' as table_name,
    COUNT(*) as remaining_count
FROM article_previews
WHERE user_id IN (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')

UNION ALL

SELECT 
    'processing_events' as table_name,
    COUNT(*) as remaining_count
FROM processing_events pe
JOIN customers c ON pe.customer_id = c.id
WHERE c.user_id IN (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')

UNION ALL

SELECT 
    'processing' as table_name,
    COUNT(*) as remaining_count
FROM processing
WHERE user_id IN (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')

UNION ALL

SELECT 
    'youtube_channels' as table_name,
    COUNT(*) as remaining_count
FROM youtube_channels
WHERE user_id IN (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')

UNION ALL

SELECT 
    'youtube_videos' as table_name,
    COUNT(*) as remaining_count
FROM youtube_videos yv
JOIN youtube_channels yc ON yv.channel_id = yc.id
WHERE yc.user_id IN (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'); 