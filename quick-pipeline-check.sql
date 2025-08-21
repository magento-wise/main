-- Quick Pipeline Status Check
-- This script will give you a quick overview of the current pipeline state

-- 1. Quick overview of all stages
SELECT 
    'PIPELINE OVERVIEW' as section,
    workflow_stage,
    status,
    COUNT(*) as article_count
FROM articles 
WHERE workflow_stage IN ('queued_for_generation', 'generating_full_article', 'awaiting_final_approval')
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 2. Check for stuck articles
SELECT 
    'STUCK ARTICLES CHECK' as section,
    COUNT(*) as total_stuck,
    COUNT(*) FILTER (WHERE content IS NOT NULL AND content != '' AND content != 'null') as with_content,
    COUNT(*) FILTER (WHERE content IS NULL OR content = '' OR content = 'null') as without_content
FROM articles 
WHERE workflow_stage = 'generating_full_article';

-- 3. Check cron jobs
SELECT 
    'CRON JOBS CHECK' as section,
    jobname,
    schedule,
    active
FROM cron.job 
WHERE jobname LIKE '%article%' OR jobname LIKE '%process%' OR jobname LIKE '%stuck%'
ORDER BY jobname;

-- 4. Quick recommendations
SELECT 
    'RECOMMENDATIONS' as section,
    CASE 
        WHEN (SELECT COUNT(*) FROM articles WHERE workflow_stage = 'generating_full_article') > 0 
        THEN 'Run fix-stuck-generating-articles.sql to reset stuck articles'
        ELSE 'No stuck articles found'
    END as action1,
    CASE 
        WHEN (SELECT COUNT(*) FROM cron.job WHERE jobname LIKE '%process-queued-articles%' AND active = true) > 0 
        THEN 'Cron jobs are active'
        ELSE 'Check cron job setup'
    END as action2; 