-- Final Article Pipeline Diagnosis (FIXED VERSION)
-- This will help us understand why articles are stuck in generating_full_article

-- 1. Check current article distribution across workflow stages
SELECT 
    'CURRENT ARTICLE DISTRIBUTION' as info,
    workflow_stage,
    status,
    COUNT(*) as count,
    MIN(created_at) as oldest,
    MAX(created_at) as newest
FROM articles 
WHERE workflow_stage IN ('queued_for_generation', 'generating_full_article', 'awaiting_final_approval')
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 2. Check articles stuck in generating_full_article for more than 1 hour
SELECT 
    'ARTICLES STUCK IN GENERATING (OVER 1 HOUR)' as info,
    COUNT(*) as stuck_count,
    MIN(created_at) as oldest_stuck,
    MAX(created_at) as newest_stuck,
    AVG(EXTRACT(EPOCH FROM (NOW() - created_at))/3600) as avg_hours_stuck
FROM articles 
WHERE workflow_stage = 'generating_full_article' 
    AND created_at < NOW() - INTERVAL '1 hour';

-- 3. Check articles that have content but are still in generating_full_article
SELECT 
    'ARTICLES WITH CONTENT BUT STILL IN GENERATING' as info,
    COUNT(*) as count_with_content,
    COUNT(*) FILTER (WHERE content IS NOT NULL AND content != '' AND content != 'null') as has_content,
    COUNT(*) FILTER (WHERE content IS NULL OR content = '' OR content = 'null') as no_content
FROM articles 
WHERE workflow_stage = 'generating_full_article';

-- 4. Check if there are any articles that should be moved to awaiting_final_approval
SELECT 
    'ARTICLES THAT SHOULD BE MOVED TO AWAITING APPROVAL' as info,
    COUNT(*) as should_move_count
FROM articles 
WHERE workflow_stage = 'generating_full_article' 
    AND content IS NOT NULL 
    AND content != '' 
    AND content != 'null'
    AND status IN ('generating', 'pending'); -- Fixed: using correct status values

-- 5. Check cron job status for process-queued-articles
SELECT 
    'CRON JOB STATUS' as info,
    jobid,
    jobname,
    schedule,
    active
FROM cron.job 
WHERE jobname LIKE '%process-queued-articles%'
   OR jobname LIKE '%auto-fix-stuck%'
   OR jobname LIKE '%refresh-stuck%';

-- 6. Check recent function invocations (if we have access to logs)
SELECT 
    'RECENT FUNCTION ACTIVITY' as info,
    'Check Supabase Dashboard > Functions > generate-full-article for recent invocations' as action,
    'Check Supabase Dashboard > Functions > process-queued-articles for recent invocations' as action2;

-- 7. Check if there are any failed articles that need reset
SELECT 
    'FAILED ARTICLES THAT NEED RESET' as info,
    COUNT(*) as failed_count,
    COUNT(*) FILTER (WHERE status = 'generation_failed') as generation_failed,
    COUNT(*) FILTER (WHERE status = 'failed') as general_failed
FROM articles 
WHERE workflow_stage = 'generating_full_article' 
    AND status IN ('failed', 'generation_failed');

-- 8. Show sample of stuck articles for manual inspection
SELECT 
    'SAMPLE STUCK ARTICLES (FIRST 5)' as info,
    id,
    title,
    status,
    workflow_stage,
    created_at,
    CASE 
        WHEN content IS NOT NULL AND content != '' AND content != 'null' THEN 'HAS_CONTENT'
        ELSE 'NO_CONTENT'
    END as content_status
FROM articles 
WHERE workflow_stage = 'generating_full_article'
ORDER BY created_at ASC
LIMIT 5;

-- 9. Check if the required Supabase functions exist
SELECT 
    'SUPABASE FUNCTIONS CHECK' as info,
    'Available functions to check:' as description,
    'process-queued-articles' as function1,
    'auto-fix-stuck-articles' as function2,
    'refresh-stuck-articles' as function3,
    'generate-full-article' as function4;

-- 10. Summary and recommendations
SELECT 
    'DIAGNOSIS SUMMARY' as summary,
    'If articles are stuck in generating_full_article:' as issue1,
    '1. Check if process-queued-articles cron is running' as solution1,
    '2. Check if generate-full-article function is working' as solution2,
    '3. Check API keys and AI service availability' as solution3,
    '4. Run fix-stuck-generating-articles.sql to reset' as solution4;

-- 11. Quick fix recommendation
SELECT 
    'QUICK FIX RECOMMENDATION' as recommendation,
    CASE 
        WHEN (SELECT COUNT(*) FROM articles WHERE workflow_stage = 'generating_full_article' AND content IS NOT NULL AND content != '' AND content != 'null') > 0
        THEN 'Run: UPDATE articles SET workflow_stage = ''awaiting_final_approval'', status = ''pending'' WHERE workflow_stage = ''generating_full_article'' AND content IS NOT NULL AND content != '''' AND content != ''null'';'
        ELSE 'No articles with content found in generating_full_article stage'
    END as fix_sql; 