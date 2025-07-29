-- Comprehensive Article Analysis Across All Stages
-- This query provides a complete overview of all articles in the system

-- 1. OVERALL ARTICLE STATISTICS
SELECT 
    'OVERALL STATISTICS' as analysis_type,
    COUNT(*) as total_articles,
    COUNT(DISTINCT customer_id) as unique_customers,
    COUNT(CASE WHEN status = 'published' THEN 1 END) as published_articles,
    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_articles,
    COUNT(CASE WHEN status = 'queued' THEN 1 END) as queued_articles,
    COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_articles,
    ROUND(AVG(CASE WHEN published_at IS NOT NULL 
        THEN EXTRACT(EPOCH FROM (published_at - created_at))/3600 
        END), 2) as avg_hours_to_publish
FROM articles;

-- 2. WORKFLOW STAGE BREAKDOWN
SELECT 
    'WORKFLOW STAGE ANALYSIS' as analysis_type,
    workflow_stage,
    COUNT(*) as article_count,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM articles), 2) as percentage,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7_days,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as last_24_hours,
    MIN(created_at) as earliest_article,
    MAX(created_at) as latest_article
FROM articles 
GROUP BY workflow_stage 
ORDER BY article_count DESC;

-- 3. CUSTOMER-SPECIFIC ANALYSIS
SELECT 
    'CUSTOMER ANALYSIS' as analysis_type,
    c.email,
    c.full_name,
    COUNT(a.id) as total_articles,
    COUNT(CASE WHEN a.workflow_stage = 'published' THEN 1 END) as published,
    COUNT(CASE WHEN a.workflow_stage = 'queued_for_generation' THEN 1 END) as queued_for_generation,
    COUNT(CASE WHEN a.workflow_stage = 'generating_banner' THEN 1 END) as generating_banner,
    COUNT(CASE WHEN a.workflow_stage = 'awaiting_final_approval' THEN 1 END) as awaiting_approval,
    COUNT(CASE WHEN a.workflow_stage = 'publishing' THEN 1 END) as publishing,
    COUNT(CASE WHEN a.workflow_stage = 'queued_for_publishing' THEN 1 END) as queued_for_publishing,
    MAX(a.created_at) as last_activity
FROM customers c
LEFT JOIN articles a ON c.id = a.customer_id
GROUP BY c.id, c.email, c.full_name
ORDER BY total_articles DESC;

-- 4. STUCK ARTICLES ANALYSIS (articles in same stage for >24 hours)
SELECT 
    'STUCK ARTICLES ANALYSIS' as analysis_type,
    workflow_stage,
    COUNT(*) as stuck_count,
    ROUND(AVG(EXTRACT(EPOCH FROM (NOW() - created_at))/3600), 2) as avg_hours_stuck,
    MAX(EXTRACT(EPOCH FROM (NOW() - created_at))/3600) as max_hours_stuck
FROM articles 
WHERE created_at < NOW() - INTERVAL '24 hours'
    AND workflow_stage NOT IN ('published', 'rejected')
GROUP BY workflow_stage
ORDER BY avg_hours_stuck DESC;

-- 5. RECENT ACTIVITY (Last 7 days)
SELECT 
    'RECENT ACTIVITY (7 DAYS)' as analysis_type,
    DATE(created_at) as date,
    workflow_stage,
    COUNT(*) as articles_created,
    COUNT(CASE WHEN published_at IS NOT NULL THEN 1 END) as articles_published
FROM articles 
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at), workflow_stage
ORDER BY date DESC, articles_created DESC;

-- 6. ARTICLE PREVIEWS ANALYSIS
SELECT 
    'ARTICLE PREVIEWS ANALYSIS' as analysis_type,
    status,
    COUNT(*) as preview_count,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM article_previews), 2) as percentage,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7_days
FROM article_previews 
GROUP BY status
ORDER BY preview_count DESC;

-- 7. CONTENT QUEUE ANALYSIS
SELECT 
    'CONTENT QUEUE ANALYSIS' as analysis_type,
    status,
    COUNT(*) as queue_items,
    ROUND(AVG(EXTRACT(EPOCH FROM (NOW() - created_at))/3600), 2) as avg_hours_in_queue
FROM content_queue 
GROUP BY status
ORDER BY queue_items DESC;

-- 8. PUBLISHING QUEUE ANALYSIS
SELECT 
    'PUBLISHING QUEUE ANALYSIS' as analysis_type,
    status,
    COUNT(*) as publishing_items,
    ROUND(AVG(EXTRACT(EPOCH FROM (NOW() - created_at))/3600), 2) as avg_hours_in_queue
FROM publishing_queue 
GROUP BY status
ORDER BY publishing_items DESC;

-- 9. DETAILED ARTICLE SAMPLES (5 most recent from each stage)
SELECT 
    'DETAILED SAMPLES' as analysis_type,
    workflow_stage,
    id,
    title,
    customer_id,
    created_at,
    published_at,
    CASE 
        WHEN published_at IS NOT NULL 
        THEN ROUND(EXTRACT(EPOCH FROM (published_at - created_at))/3600, 2)
        ELSE NULL 
    END as hours_to_publish
FROM (
    SELECT *, 
           ROW_NUMBER() OVER (PARTITION BY workflow_stage ORDER BY created_at DESC) as rn
    FROM articles
) ranked
WHERE rn <= 5
ORDER BY workflow_stage, created_at DESC;

-- 10. PERFORMANCE METRICS
SELECT 
    'PERFORMANCE METRICS' as analysis_type,
    'Average time to publish' as metric,
    ROUND(AVG(CASE WHEN published_at IS NOT NULL 
        THEN EXTRACT(EPOCH FROM (published_at - created_at))/3600 
        END), 2) as value_hours
FROM articles
WHERE published_at IS NOT NULL

UNION ALL

SELECT 
    'PERFORMANCE METRICS' as analysis_type,
    'Articles published today' as metric,
    COUNT(*) as value_hours
FROM articles 
WHERE DATE(published_at) = CURRENT_DATE

UNION ALL

SELECT 
    'PERFORMANCE METRICS' as analysis_type,
    'Articles created today' as metric,
    COUNT(*) as value_hours
FROM articles 
WHERE DATE(created_at) = CURRENT_DATE

UNION ALL

SELECT 
    'PERFORMANCE METRICS' as analysis_type,
    'Success rate (published/total)' as metric,
    ROUND(COUNT(CASE WHEN status = 'published' THEN 1 END) * 100.0 / COUNT(*), 2) as value_hours
FROM articles; 