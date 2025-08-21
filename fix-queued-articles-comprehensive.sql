-- Comprehensive fix for articles stuck in queued_for_generation
-- This addresses the 160 articles issue and sets up proper automation

-- 1. First, let's see the current state
SELECT 
    'DIAGNOSTIC: Current state before fix' as info,
    COUNT(*) as total_queued,
    COUNT(*) FILTER (WHERE status = 'pending') as pending,
    COUNT(*) FILTER (WHERE status = 'generating') as generating,
    COUNT(*) FILTER (WHERE status = 'failed') as failed,
    COUNT(*) FILTER (WHERE status = 'failed') as failed_articles
FROM articles 
WHERE workflow_stage = 'queued_for_generation';

-- 2. Reset all stuck articles to proper state
UPDATE articles 
SET 
    status = 'pending'
WHERE workflow_stage = 'queued_for_generation' 
    AND status IN ('generating', 'failed');

-- 3. Move articles with content to awaiting_final_approval
UPDATE articles 
SET 
    workflow_stage = 'awaiting_final_approval',
    status = 'pending'
WHERE workflow_stage = 'queued_for_generation' 
    AND content IS NOT NULL 
    AND content != ''
    AND content != 'null';

-- 4. Fix articles that have been stuck for too long (more than 2 hours)
UPDATE articles 
SET 
    workflow_stage = 'queued_for_generation',
    status = 'pending'
WHERE workflow_stage = 'queued_for_generation' 
    AND created_at < NOW() - INTERVAL '2 hours'
    AND (content IS NULL OR content = '' OR content = 'null');

-- 5. Ensure proper preview_id linkage
UPDATE articles 
SET 
    preview_id = p.id
FROM article_previews p 
WHERE articles.id = p.generation_article_id 
    AND articles.preview_id IS NULL
    AND articles.workflow_stage = 'queued_for_generation';

-- 6. Create a cron job to automatically process queued articles
-- This will run every 5 minutes to process the queue
SELECT cron.schedule(
  'process-queued-articles-schedule',
  '*/5 * * * *', -- Run every 5 minutes
  $$
  SELECT
    net.http_post(
        url:='https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/process-queued-articles',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
        body:='{"automated": true, "trigger": "cron"}'::jsonb
    ) as request_id;
  $$
);

-- 7. Create a function to manually trigger queue processing
CREATE OR REPLACE FUNCTION trigger_queue_processing()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- This function can be called manually to trigger queue processing
  PERFORM net.http_post(
    url:='https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/process-queued-articles',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
    body:='{"manual": true, "trigger": "function"}'::jsonb
  );
END;
$$;

-- 8. Create a monitoring function to check queue health
CREATE OR REPLACE FUNCTION check_queue_health()
RETURNS TABLE(
    total_queued bigint,
    pending_count bigint,
    generating_count bigint,
    failed_count bigint,
    oldest_queued timestamp with time zone,
    newest_queued timestamp with time zone
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_queued,
    COUNT(*) FILTER (WHERE status = 'pending') as pending_count,
    COUNT(*) FILTER (WHERE status = 'generating') as generating_count,
    COUNT(*) FILTER (WHERE status = 'failed') as failed_count,
    MIN(created_at) as oldest_queued,
    MAX(created_at) as newest_queued
  FROM articles 
  WHERE workflow_stage = 'queued_for_generation';
END;
$$;

-- 9. Create a function to reset stuck articles
CREATE OR REPLACE FUNCTION reset_stuck_articles()
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
    reset_count integer;
BEGIN
  UPDATE articles 
  SET 
    status = 'pending'
  WHERE workflow_stage = 'queued_for_generation' 
    AND status IN ('generating', 'failed')
    AND created_at < NOW() - INTERVAL '1 hour';
    
  GET DIAGNOSTICS reset_count = ROW_COUNT;
  RETURN reset_count;
END;
$$;

-- 10. Verify the fix
SELECT 
    'AFTER FIX: Queue status' as info,
    COUNT(*) as total_queued,
    COUNT(*) FILTER (WHERE status = 'pending') as pending,
    COUNT(*) FILTER (WHERE status = 'generating') as generating,
    COUNT(*) FILTER (WHERE status = 'failed') as failed
FROM articles 
WHERE workflow_stage = 'queued_for_generation';

-- 11. Show workflow stage distribution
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

-- 12. Test the queue health function
SELECT * FROM check_queue_health();

-- 13. Summary of actions taken
SELECT 
    'FIX SUMMARY' as summary,
    'Articles reset to pending status' as action_1,
    'Articles with content moved to awaiting_final_approval' as action_2,
    'Cron job created to run every 5 minutes' as action_3,
    'Manual trigger function created' as action_4,
    'Queue health monitoring function created' as action_5,
    'Next: Monitor queue processing for next 10 minutes' as next_step; 