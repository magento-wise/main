-- Fix articles stuck in generating_full_article stage
-- This script will move articles with content to awaiting_final_approval
-- and reset articles without content to queued_for_generation

-- 1. First, let's see what we're dealing with
SELECT 
    'BEFORE FIX: Articles stuck in generating_full_article' as info,
    COUNT(*) as total_stuck,
    COUNT(*) FILTER (WHERE content IS NOT NULL AND content != '' AND content != 'null') as with_content,
    COUNT(*) FILTER (WHERE content IS NULL OR content = '' OR content = 'null') as without_content,
    COUNT(*) FILTER (WHERE status = 'generating') as currently_generating,
    COUNT(*) FILTER (WHERE status = 'failed') as failed
FROM articles 
WHERE workflow_stage = 'generating_full_article';

-- 2. Move articles with content to awaiting_final_approval
UPDATE articles 
SET 
    workflow_stage = 'awaiting_final_approval',
    status = 'pending'
WHERE workflow_stage = 'generating_full_article' 
    AND content IS NOT NULL 
    AND content != '' 
    AND content != 'null';

-- 3. Reset articles without content back to queued_for_generation
UPDATE articles 
SET 
    workflow_stage = 'queued_for_generation',
    status = 'pending'
WHERE workflow_stage = 'generating_full_article' 
    AND (content IS NULL OR content = '' OR content = 'null')
    AND created_at < NOW() - INTERVAL '30 minutes'; -- Only reset articles stuck for more than 30 minutes

-- 4. Reset failed articles
UPDATE articles 
SET 
    workflow_stage = 'queued_for_generation',
    status = 'pending'
WHERE workflow_stage = 'generating_full_article' 
    AND status IN ('failed', 'generation_failed');

-- 5. Check the results
SELECT 
    'AFTER FIX: Article distribution' as info,
    workflow_stage,
    status,
    COUNT(*) as count
FROM articles 
WHERE workflow_stage IN ('queued_for_generation', 'generating_full_article', 'awaiting_final_approval')
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 6. Show summary of changes
SELECT 
    'FIX SUMMARY' as summary,
    'Articles with content moved to awaiting_final_approval' as action_1,
    'Articles without content reset to queued_for_generation' as action_2,
    'Failed articles reset to queued_for_generation' as action_3,
    'Next: Monitor the process-queued-articles cron job' as next_step;

-- 7. Check if the cron job is running (using correct column names)
SELECT 
    'CRON JOB STATUS' as info,
    jobname,
    schedule,
    active
FROM cron.job 
WHERE jobname LIKE '%process-queued-articles%'
   OR jobname LIKE '%auto-fix-stuck%'; 