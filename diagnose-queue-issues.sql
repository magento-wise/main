-- Diagnostic script to check the current state of queued articles
-- This will help identify why 160 articles are stuck in queued_for_generation

-- 1. Check how many articles are currently in queued_for_generation
SELECT 
    COUNT(*) as total_queued_articles,
    COUNT(*) FILTER (WHERE status = 'pending') as pending_articles,
    COUNT(*) FILTER (WHERE status = 'generating') as generating_articles,
    COUNT(*) FILTER (WHERE status = 'failed') as failed_articles,
    COUNT(*) FILTER (WHERE status = 'generation_failed') as generation_failed_articles
FROM articles 
WHERE workflow_stage = 'queued_for_generation';

-- 2. Check the age of queued articles (how long they've been stuck)
SELECT 
    COUNT(*) as articles_count,
    CASE 
        WHEN created_at > NOW() - INTERVAL '1 hour' THEN 'Less than 1 hour'
        WHEN created_at > NOW() - INTERVAL '6 hours' THEN '1-6 hours'
        WHEN created_at > NOW() - INTERVAL '24 hours' THEN '6-24 hours'
        WHEN created_at > NOW() - INTERVAL '7 days' THEN '1-7 days'
        ELSE 'More than 7 days'
    END as age_group
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
GROUP BY age_group
ORDER BY age_group;

-- 3. Check if articles have associated previews (required for generation)
SELECT 
    COUNT(*) as articles_without_previews,
    COUNT(*) FILTER (WHERE preview_id IS NULL) as missing_preview_id,
    COUNT(*) FILTER (WHERE preview_id IS NOT NULL) as has_preview_id
FROM articles 
WHERE workflow_stage = 'queued_for_generation';

-- 4. Check if the associated previews exist and are approved
SELECT 
    a.id as article_id,
    a.title as article_title,
    a.preview_id,
    p.id as preview_exists,
    p.status as preview_status,
    p.approved_at as preview_approved_at
FROM articles a
LEFT JOIN article_previews p ON a.preview_id = p.id
WHERE a.workflow_stage = 'queued_for_generation'
LIMIT 10;

-- 5. Check customer distribution of queued articles
SELECT 
    c.full_name as customer_name,
    COUNT(*) as queued_articles_count,
    MIN(a.created_at) as oldest_queued,
    MAX(a.created_at) as newest_queued
FROM articles a
JOIN customers c ON a.customer_id = c.id
WHERE a.workflow_stage = 'queued_for_generation'
GROUP BY c.id, c.full_name
ORDER BY queued_articles_count DESC;

-- 6. Check if there are any recent processing events
SELECT 
    COUNT(*) as recent_events,
    event_type,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '1 hour') as last_hour,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') as last_24_hours
FROM processing_events 
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY event_type
ORDER BY recent_events DESC;

-- 7. Check for any failed generation attempts
SELECT 
    COUNT(*) as failed_attempts,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '1 hour') as failed_last_hour,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') as failed_last_24_hours
FROM articles 
WHERE status IN ('failed', 'generation_failed')
    AND created_at > NOW() - INTERVAL '7 days';

-- 8. Check if the process-queued-articles function is being called
-- (This would be visible in Supabase logs, but we can check for recent activity)
SELECT 
    'No direct way to check function calls from SQL' as note,
    'Check Supabase Dashboard > Functions > process-queued-articles for recent invocations' as action; 