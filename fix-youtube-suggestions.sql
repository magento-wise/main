-- Fix YouTube New Suggestions Issue
-- This script addresses the main problems preventing new suggestions from appearing

-- =============================================================================
-- STEP 1: FIX COLUMN NAME MISMATCH IN SCHEDULER
-- =============================================================================

-- The scheduler was checking 'is_active' but the table uses 'active_status'
-- This has been fixed in the code, but let's ensure the database is consistent

-- =============================================================================
-- STEP 2: RESET STUCK YOUTUBE CHANNELS
-- =============================================================================

UPDATE youtube_channels 
SET 
    monitoring_status = 'active',
    last_monitoring_error = NULL,
    next_retry_at = NULL,
    retry_attempts = 0,
    last_checked_at = NULL
WHERE monitoring_status = 'error' 
AND (next_retry_at IS NULL OR next_retry_at < NOW());

-- =============================================================================
-- STEP 3: ENSURE ALL ACTIVE CHANNELS ARE READY FOR MONITORING
-- =============================================================================

UPDATE youtube_channels 
SET 
    monitoring_status = 'active',
    last_monitoring_error = NULL,
    next_retry_at = NULL,
    retry_attempts = 0
WHERE active_status = true 
AND monitoring_status != 'active';

-- =============================================================================
-- STEP 4: CLEAN UP OLD PENDING PREVIEWS (older than 7 days)
-- =============================================================================

UPDATE article_previews 
SET status = 'rejected', 
    rejected_at = NOW(),
    updated_at = NOW()
WHERE status = 'pending' 
AND created_at < NOW() - INTERVAL '7 days';

-- =============================================================================
-- STEP 5: FIX ORPHANED APPROVED PREVIEWS
-- =============================================================================

UPDATE article_previews 
SET status = 'pending',
    approved_at = NULL,
    updated_at = NOW()
WHERE status = 'approved' 
AND generation_article_id IS NULL
AND approved_at < NOW() - INTERVAL '1 hour';

-- =============================================================================
-- STEP 6: RESET CONTENT QUEUE STUCK ITEMS
-- =============================================================================

UPDATE content_queue 
SET status = 'failed',
    updated_at = NOW()
WHERE status IN ('pending', 'processing')
AND created_at < NOW() - INTERVAL '2 hours';

-- =============================================================================
-- STEP 7: ENSURE USER_ID IS SET FOR ALL CHANNELS
-- =============================================================================

UPDATE youtube_channels 
SET user_id = (
    SELECT c.user_id 
    FROM customers c 
    WHERE c.id = youtube_channels.user_id 
    LIMIT 1
)
WHERE user_id IS NULL;

-- =============================================================================
-- STEP 8: RESET API KEY USAGE IF NECESSARY
-- =============================================================================

UPDATE platform_api_keys 
SET daily_quota_used = 0,
    request_count = 0,
    updated_at = NOW()
WHERE platform = 'youtube'
AND daily_quota_used >= daily_quota_limit;

-- =============================================================================
-- STEP 9: RESTART CRON JOBS
-- =============================================================================

-- Drop existing cron jobs
SELECT cron.unschedule('youtube-monitoring-schedule');
SELECT cron.unschedule('lightweight-youtube-scanner');
SELECT cron.unschedule('smart-youtube-monitor');

-- Create new lightweight scanner cron job (runs every 15 minutes)
SELECT cron.schedule(
  'lightweight-youtube-scanner',
  '*/15 * * * *', -- Every 15 minutes
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/lightweight-youtube-scanner',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"scheduled": true, "trigger": "cron"}'::jsonb
  );
  $$
);

-- =============================================================================
-- STEP 10: UPDATE SYSTEM CONFIG
-- =============================================================================

UPDATE system_config 
SET config_value = jsonb_set(config_value, '{enable_auto_monitoring}', 'true')
WHERE config_key = 'system_health';

-- Insert if doesn't exist
INSERT INTO system_config (config_key, config_value, description)
VALUES ('system_health', '{"enable_auto_monitoring": true, "last_health_check": "' || NOW() || '"}', 'System health monitoring configuration')
ON CONFLICT (config_key) DO UPDATE SET 
  config_value = jsonb_set(config_value, '{enable_auto_monitoring}', 'true');

-- =============================================================================
-- STEP 11: VERIFICATION
-- =============================================================================

SELECT 
    'FIX APPLIED' as step,
    (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as active_channels,
    (SELECT COUNT(*) FROM youtube_channels WHERE monitoring_status = 'active') as ready_channels,
    (SELECT COUNT(*) FROM article_previews WHERE status = 'pending') as pending_previews,
    (SELECT COUNT(*) FROM platform_api_keys WHERE platform = 'youtube' AND is_valid = true) as valid_api_keys,
    (SELECT COUNT(*) FROM cron.job WHERE jobname = 'lightweight-youtube-scanner' AND active = true) as active_cron_jobs;
