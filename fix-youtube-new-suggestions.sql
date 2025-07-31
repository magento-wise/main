-- Fix YouTube New Suggestions Issue
-- This script addresses the main problems preventing new suggestions from appearing

-- 1. FIX COLUMN NAME MISMATCH IN SCHEDULER
-- The scheduler was checking 'is_active' but the table uses 'active_status'
-- This has been fixed in the code, but let's ensure the database is consistent

-- 2. RESET STUCK YOUTUBE CHANNELS
UPDATE youtube_channels 
SET 
    monitoring_status = 'active',
    last_monitoring_error = NULL,
    next_retry_at = NULL,
    retry_attempts = 0,
    last_checked_at = NULL
WHERE monitoring_status = 'error' 
AND (next_retry_at IS NULL OR next_retry_at < NOW());

-- 3. ENSURE ALL ACTIVE CHANNELS ARE READY FOR MONITORING
UPDATE youtube_channels 
SET 
    monitoring_status = 'active',
    last_monitoring_error = NULL,
    next_retry_at = NULL,
    retry_attempts = 0
WHERE active_status = true 
AND monitoring_status != 'active';

-- 4. CLEAN UP OLD PENDING PREVIEWS (older than 7 days)
UPDATE article_previews 
SET status = 'rejected', 
    rejected_at = NOW(),
    updated_at = NOW()
WHERE status = 'pending' 
AND created_at < NOW() - INTERVAL '7 days';

-- 5. FIX ORPHANED APPROVED PREVIEWS
UPDATE article_previews 
SET status = 'pending',
    approved_at = NULL,
    updated_at = NOW()
WHERE status = 'approved' 
AND generation_article_id IS NULL
AND approved_at < NOW() - INTERVAL '1 hour';

-- 6. RESET CONTENT QUEUE STUCK ITEMS
UPDATE content_queue 
SET status = 'failed',
    updated_at = NOW()
WHERE status IN ('pending', 'processing')
AND created_at < NOW() - INTERVAL '2 hours';

-- 7. ENSURE CUSTOMER_ID IS SET FOR ALL CHANNELS
UPDATE youtube_channels 
SET customer_id = (
    SELECT c.id 
    FROM customers c 
    WHERE c.user_id = youtube_channels.user_id 
    LIMIT 1
)
WHERE customer_id IS NULL;

-- 8. RESET API KEY USAGE IF NECESSARY
UPDATE platform_api_keys 
SET daily_quota_used = 0,
    request_count = 0,
    updated_at = NOW()
WHERE platform = 'youtube'
AND daily_quota_used >= daily_quota_limit
AND updated_at < NOW() - INTERVAL '24 hours';

-- 9. CREATE MISSING INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_article_previews_video_id_status 
ON article_previews(video_id, status);

CREATE INDEX IF NOT EXISTS idx_article_previews_customer_status 
ON article_previews(customer_id, status);

CREATE INDEX IF NOT EXISTS idx_youtube_channels_customer_active 
ON youtube_channels(customer_id, active_status, monitoring_status);

-- 10. LOG THE FIX OPERATION
INSERT INTO audit_log (
    action, 
    table_name, 
    user_id, 
    new_values
) VALUES (
    'fix_youtube_new_suggestions',
    'youtube_channels,article_previews,content_queue',
    NULL,
    jsonb_build_object(
        'fix_date', NOW(),
        'description', 'Applied YouTube new suggestions fixes',
        'issues_fixed', jsonb_build_array(
            'Column name mismatch in scheduler',
            'Stuck YouTube channels',
            'Old pending previews',
            'Orphaned approved previews',
            'Stuck content queue items',
            'Missing customer_id on channels',
            'API key quota reset',
            'Missing performance indexes'
        )
    )
);

-- 11. VERIFY THE FIX
SELECT 
    'VERIFICATION' as check_type,
    COUNT(*) as total_channels,
    COUNT(CASE WHEN active_status = true AND monitoring_status = 'active' THEN 1 END) as ready_channels,
    COUNT(CASE WHEN monitoring_status = 'error' THEN 1 END) as error_channels
FROM youtube_channels;

SELECT 
    'PREVIEWS STATUS' as check_type,
    status,
    COUNT(*) as count,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h
FROM article_previews 
GROUP BY status
ORDER BY count DESC; 