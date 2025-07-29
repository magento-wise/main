-- New Suggestions Diagnostic Query
-- Run each query separately to diagnose why new suggestions aren't appearing

-- 1. CHECK ARTICLE PREVIEWS STATUS
SELECT 
    'ARTICLE PREVIEWS STATUS' as analysis_type,
    status,
    COUNT(*) as count,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7_days,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as last_24_hours
FROM article_previews 
GROUP BY status
ORDER BY count DESC;

-- 2. CHECK PENDING PREVIEWS (These should show in New Suggestions)
SELECT 
    'PENDING PREVIEWS DETAIL' as analysis_type,
    id,
    suggested_title,
    status,
    created_at,
    user_id,
    customer_id,
    video_id,
    generation_article_id
FROM article_previews 
WHERE status = 'pending'
ORDER BY created_at DESC
LIMIT 10;

-- 3. CHECK RECENTLY APPROVED PREVIEWS
SELECT 
    'RECENTLY APPROVED PREVIEWS' as analysis_type,
    id,
    suggested_title,
    status,
    approved_at,
    created_at,
    generation_article_id
FROM article_previews 
WHERE status = 'approved'
AND approved_at >= NOW() - INTERVAL '7 days'
ORDER BY approved_at DESC
LIMIT 10;

-- 4. CHECK ARTICLES IN QUEUED FOR GENERATION
SELECT 
    'ARTICLES QUEUED FOR GENERATION' as analysis_type,
    id,
    title,
    workflow_stage,
    created_at,
    customer_id
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
ORDER BY created_at DESC
LIMIT 10;

-- 5. CHECK CONTENT QUEUE FOR PROCESSING ITEMS
SELECT 
    'CONTENT QUEUE PROCESSING' as analysis_type,
    id,
    status,
    created_at,
    updated_at,
    client_id,
    content_type,
    ROUND(EXTRACT(EPOCH FROM (NOW() - created_at))/3600, 2) as hours_in_queue
FROM content_queue 
WHERE status IN ('pending', 'processing')
ORDER BY created_at ASC;

-- 6. CHECK YOUTUBE CHANNELS FOR NEW VIDEOS
SELECT 
    'YOUTUBE CHANNELS STATUS' as analysis_type,
    id,
    channel_name,
    active_status,
    last_processed_at,
    articles_generated,
    last_video_processed,
    ROUND(EXTRACT(EPOCH FROM (NOW() - last_processed_at))/3600, 2) as hours_since_last_process
FROM youtube_channels 
ORDER BY last_processed_at DESC;

-- 7. CHECK FOR ORPHANED PREVIEWS (previews without linked articles)
SELECT 
    'ORPHANED PREVIEWS' as analysis_type,
    id,
    suggested_title,
    status,
    created_at,
    generation_article_id
FROM article_previews 
WHERE status = 'approved'
AND generation_article_id IS NULL
ORDER BY created_at DESC
LIMIT 10;

-- 8. CHECK FOR STUCK ARTICLES IN GENERATION
SELECT 
    'STUCK ARTICLES IN GENERATION' as analysis_type,
    id,
    title,
    workflow_stage,
    created_at,
    customer_id,
    ROUND(EXTRACT(EPOCH FROM (NOW() - created_at))/3600, 2) as hours_stuck
FROM articles 
WHERE workflow_stage IN ('queued_for_generation', 'generating_banner')
AND created_at < NOW() - INTERVAL '24 hours'
ORDER BY created_at ASC; 