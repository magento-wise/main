-- Fix YouTube Monitoring and New Suggestions Issues
-- Run this script to fix common problems

-- 1. RESET STUCK YOUTUBE CHANNELS
UPDATE youtube_channels 
SET 
    monitoring_status = 'active',
    last_monitoring_error = NULL,
    next_retry_at = NULL,
    retry_attempts = 0,
    last_checked_at = NULL
WHERE monitoring_status = 'error' 
AND (next_retry_at IS NULL OR next_retry_at < NOW());

-- 2. CLEAN UP DUPLICATE ARTICLE PREVIEWS
DELETE FROM article_previews 
WHERE id IN (
    SELECT id FROM (
        SELECT id, 
               ROW_NUMBER() OVER (PARTITION BY video_id, customer_id ORDER BY created_at DESC) as rn
        FROM article_previews 
        WHERE video_id IS NOT NULL
    ) t 
    WHERE rn > 1
);

-- 3. RESET PENDING PREVIEWS THAT ARE TOO OLD (older than 7 days)
UPDATE article_previews 
SET status = 'rejected', 
    rejected_at = NOW(),
    updated_at = NOW()
WHERE status = 'pending' 
AND created_at < NOW() - INTERVAL '7 days';

-- 4. FIX ORPHANED APPROVED PREVIEWS
UPDATE article_previews 
SET status = 'pending',
    approved_at = NULL,
    updated_at = NOW()
WHERE status = 'approved' 
AND generation_article_id IS NULL
AND approved_at < NOW() - INTERVAL '1 hour';

-- 5. RESET CONTENT QUEUE STUCK ITEMS
UPDATE content_queue 
SET status = 'failed',
    updated_at = NOW()
WHERE status IN ('pending', 'processing')
AND created_at < NOW() - INTERVAL '2 hours';

-- 6. ENSURE YOUTUBE CHANNELS HAVE PROPER CUSTOMER_ID
UPDATE youtube_channels 
SET customer_id = (
    SELECT c.id 
    FROM customers c 
    WHERE c.user_id = youtube_channels.user_id 
    LIMIT 1
)
WHERE customer_id IS NULL;

-- 7. RESET MONITORING STATUS FOR ACTIVE CHANNELS
UPDATE youtube_channels 
SET 
    monitoring_status = 'active',
    last_monitoring_error = NULL,
    next_retry_at = NULL,
    retry_attempts = 0
WHERE active_status = true 
AND monitoring_status != 'active';

-- 8. CLEAN UP OLD REJECTED CONTENT
DELETE FROM article_previews 
WHERE status = 'rejected' 
AND rejected_at < NOW() - INTERVAL '30 days';

-- 9. FIX ARTICLES STUCK IN GENERATION
UPDATE articles 
SET workflow_stage = 'queued_for_generation',
    status = 'queued',
    updated_at = NOW()
WHERE workflow_stage = 'generating_full_article'
AND created_at < NOW() - INTERVAL '2 hours';

-- 10. RESET API KEY USAGE IF NECESSARY
UPDATE platform_api_keys 
SET daily_quota_used = 0,
    request_count = 0,
    updated_at = NOW()
WHERE platform = 'youtube'
AND daily_quota_used >= daily_quota_limit
AND updated_at < NOW() - INTERVAL '24 hours';

-- 11. CREATE MISSING INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_article_previews_video_id_status 
ON article_previews(video_id, status);

CREATE INDEX IF NOT EXISTS idx_article_previews_customer_status 
ON article_previews(customer_id, status);

CREATE INDEX IF NOT EXISTS idx_youtube_channels_customer_active 
ON youtube_channels(customer_id, active_status, monitoring_status);

-- 12. LOG THE FIX OPERATION
INSERT INTO audit_log (
    action, 
    table_name, 
    user_id, 
    new_values
) VALUES (
    'fix_youtube_monitoring',
    'youtube_channels,article_previews,content_queue',
    NULL,
    jsonb_build_object(
        'fix_date', NOW(),
        'description', 'Applied YouTube monitoring fixes'
    )
); 