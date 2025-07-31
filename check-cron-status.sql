-- Check cron jobs status
SELECT 
    jobid,
    jobname,
    schedule,
    active,
    last_run,
    next_run
FROM cron.job 
WHERE jobname LIKE '%article%' 
   OR jobname LIKE '%process%'
   OR jobname LIKE '%queue%'
ORDER BY jobname;

-- Check articles stuck in generating_full_article
SELECT 
    'ARTICLES STUCK IN GENERATING' as status,
    COUNT(*) as total_stuck,
    COUNT(*) FILTER (WHERE status = 'generating') as currently_generating,
    COUNT(*) FILTER (WHERE status = 'pending') as pending_generation,
    COUNT(*) FILTER (WHERE status = 'failed') as failed_generation,
    MIN(created_at) as oldest_stuck,
    MAX(created_at) as newest_stuck
FROM articles 
WHERE workflow_stage = 'generating_full_article';

-- Check articles in queued_for_generation
SELECT 
    'ARTICLES IN QUEUE' as status,
    COUNT(*) as total_queued,
    COUNT(*) FILTER (WHERE status = 'pending') as pending,
    COUNT(*) FILTER (WHERE status = 'generating') as generating,
    COUNT(*) FILTER (WHERE status = 'failed') as failed,
    MIN(created_at) as oldest_queued,
    MAX(created_at) as newest_queued
FROM articles 
WHERE workflow_stage = 'queued_for_generation';

-- Check articles in awaiting_final_approval
SELECT 
    'ARTICLES AWAITING APPROVAL' as status,
    COUNT(*) as total_awaiting,
    COUNT(*) FILTER (WHERE status = 'pending') as pending,
    COUNT(*) FILTER (WHERE status = 'approved') as approved,
    COUNT(*) FILTER (WHERE status = 'rejected') as rejected,
    MIN(created_at) as oldest_awaiting,
    MAX(created_at) as newest_awaiting
FROM articles 
WHERE workflow_stage = 'awaiting_final_approval';

-- Check recent function invocations (if available)
SELECT 
    'RECENT FUNCTION CALLS' as info,
    'Check Supabase Dashboard > Functions for recent invocations' as action; 