-- Fix script for articles stuck in queued_for_generation
-- This will reset the workflow and ensure proper processing

-- 1. First, let's see what we're dealing with
SELECT 
    'Current state before fix:' as status,
    COUNT(*) as total_queued,
    COUNT(*) FILTER (WHERE status = 'pending') as pending,
    COUNT(*) FILTER (WHERE status = 'generating') as generating,
    COUNT(*) FILTER (WHERE status = 'failed') as failed
FROM articles 
WHERE workflow_stage = 'queued_for_generation';

-- 2. Reset all articles in queued_for_generation to proper state
-- Articles that have content should move to awaiting_final_approval
-- Articles without content should stay in queued_for_generation but reset status
UPDATE articles 
SET 
    status = 'pending',
    updated_at = NOW()
WHERE workflow_stage = 'queued_for_generation' 
    AND status IN ('generating', 'failed', 'generation_failed');

-- 3. Move articles with content to awaiting_final_approval
UPDATE articles 
SET 
    workflow_stage = 'awaiting_final_approval',
    status = 'pending',
    updated_at = NOW()
WHERE workflow_stage = 'queued_for_generation' 
    AND content IS NOT NULL 
    AND content != '';

-- 4. Ensure all articles have proper preview_id linkage
-- Find articles without preview_id but with generation_article_id in previews
UPDATE articles 
SET 
    preview_id = p.id
FROM article_previews p 
WHERE articles.id = p.generation_article_id 
    AND articles.preview_id IS NULL
    AND articles.workflow_stage = 'queued_for_generation';

-- 5. Reset articles that have been stuck for too long (more than 24 hours)
UPDATE articles 
SET 
    workflow_stage = 'queued_for_generation',
    status = 'pending',
    updated_at = NOW()
WHERE workflow_stage = 'queued_for_generation' 
    AND created_at < NOW() - INTERVAL '24 hours'
    AND (content IS NULL OR content = '');

-- 6. Verify the fix
SELECT 
    'After fix:' as status,
    COUNT(*) as total_queued,
    COUNT(*) FILTER (WHERE status = 'pending') as pending,
    COUNT(*) FILTER (WHERE status = 'generating') as generating,
    COUNT(*) FILTER (WHERE status = 'failed') as failed
FROM articles 
WHERE workflow_stage = 'queued_for_generation';

-- 7. Show distribution of articles by workflow stage
SELECT 
    workflow_stage,
    COUNT(*) as count,
    COUNT(*) FILTER (WHERE status = 'pending') as pending,
    COUNT(*) FILTER (WHERE status = 'generating') as generating,
    COUNT(*) FILTER (WHERE status = 'failed') as failed
FROM articles 
WHERE workflow_stage IN ('queued_for_generation', 'awaiting_final_approval', 'generating_full_article')
GROUP BY workflow_stage
ORDER BY workflow_stage;

-- 8. Check for any orphaned articles (no preview association)
SELECT 
    COUNT(*) as orphaned_articles
FROM articles a
LEFT JOIN article_previews p ON a.preview_id = p.id
WHERE a.workflow_stage = 'queued_for_generation'
    AND p.id IS NULL;

-- 9. Create a summary of what was fixed
SELECT 
    'Fix Summary' as summary,
    'Articles reset to pending status' as action_1,
    'Articles with content moved to awaiting_final_approval' as action_2,
    'Orphaned articles identified' as action_3,
    'Next: Run process-queued-articles function' as next_step; 