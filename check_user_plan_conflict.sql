-- Check User Plan vs General Cron Conflict
-- This script identifies conflicts between individual user monitoring and general cron job

-- =============================================================================
-- STEP 1: CHECK USER PLAN SETTINGS
-- =============================================================================

SELECT
  'USER_PLAN_SETTINGS' as check_name,
  COUNT(*) as total_users,
  COUNT(CASE WHEN bp.scan_frequency_minutes IS NOT NULL THEN 1 END) as users_with_plan_frequency,
  COUNT(CASE WHEN upo.scan_frequency_override IS NOT NULL THEN 1 END) as users_with_overrides,
  AVG(COALESCE(upo.scan_frequency_override, bp.scan_frequency_minutes, 360)) as avg_scan_frequency_minutes,
  MIN(COALESCE(upo.scan_frequency_override, bp.scan_frequency_minutes, 360)) as min_scan_frequency_minutes,
  MAX(COALESCE(upo.scan_frequency_override, bp.scan_frequency_minutes, 360)) as max_scan_frequency_minutes
FROM customers c
LEFT JOIN billing_plans bp ON c.plan_id = bp.id
LEFT JOIN user_plan_overrides upo ON c.user_id = upo.user_id;

-- =============================================================================
-- STEP 2: CHECK CHANNEL SCAN TIMING
-- =============================================================================

SELECT
  'CHANNEL_SCAN_TIMING' as check_name,
  COUNT(*) as total_channels,
  COUNT(CASE WHEN next_scan_at IS NOT NULL THEN 1 END) as channels_with_next_scan,
  COUNT(CASE WHEN next_scan_at < NOW() THEN 1 END) as channels_overdue_for_scan,
  COUNT(CASE WHEN next_scan_at > NOW() + INTERVAL '6 hours' THEN 1 END) as channels_not_due_for_6h,
  COUNT(CASE WHEN next_scan_at BETWEEN NOW() AND NOW() + INTERVAL '6 hours' THEN 1 END) as channels_due_within_6h
FROM youtube_channels
WHERE active_status = true;

-- =============================================================================
-- STEP 3: CHECK CONFLICTING CHANNELS
-- =============================================================================

SELECT
  'CONFLICTING_CHANNELS' as check_name,
  c.channel_name,
  c.channel_id,
  c.user_id,
  c.next_scan_at,
  c.last_checked_at,
  COALESCE(upo.scan_frequency_override, bp.scan_frequency_minutes, 360) as user_scan_frequency_minutes,
  CASE 
    WHEN c.next_scan_at > NOW() + INTERVAL '6 hours' THEN 'Will be scanned by cron before user plan'
    WHEN c.next_scan_at < NOW() THEN 'Overdue but cron may not respect user timing'
    ELSE 'Timing conflict possible'
  END as conflict_type
FROM youtube_channels c
LEFT JOIN customers cust ON c.user_id = cust.id
LEFT JOIN billing_plans bp ON cust.plan_id = bp.id
LEFT JOIN user_plan_overrides upo ON cust.user_id = upo.user_id
WHERE c.active_status = true
AND (
  c.next_scan_at > NOW() + INTERVAL '6 hours' OR
  c.next_scan_at < NOW()
)
ORDER BY c.next_scan_at ASC;

-- =============================================================================
-- STEP 4: CHECK CRON JOB FREQUENCY
-- =============================================================================

SELECT
  'CRON_JOB_ANALYSIS' as check_name,
  jobname,
  active,
  schedule,
  CASE 
    WHEN schedule = '0 */6 * * *' THEN 'Every 6 hours'
    WHEN schedule = '0 */4 * * *' THEN 'Every 4 hours'
    WHEN schedule = '0 */2 * * *' THEN 'Every 2 hours'
    WHEN schedule = '0 * * * *' THEN 'Every hour'
    ELSE 'Custom schedule'
  END as schedule_description,
  CASE 
    WHEN command LIKE '%schedule-youtube-monitor%' THEN 'General monitoring'
    WHEN command LIKE '%youtube-monitor%' THEN 'Direct monitoring'
    ELSE 'Unknown function'
  END as function_type
FROM cron.job 
WHERE jobname LIKE '%youtube%' OR jobname LIKE '%monitor%';

-- =============================================================================
-- STEP 5: RECOMMENDATIONS
-- =============================================================================

SELECT 'RECOMMENDATIONS:' as info,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND next_scan_at > NOW() + INTERVAL '6 hours') > 0
    THEN 'General cron will override user plan timing for some channels'
    ELSE 'No immediate timing conflicts detected'
  END as timing_conflict_status,
  CASE 
    WHEN (SELECT COUNT(*) FROM customers c LEFT JOIN billing_plans bp ON c.plan_id = bp.id WHERE bp.scan_frequency_minutes < 360) > 0
    THEN 'Some users have scan frequency less than 6 hours - cron may interfere'
    ELSE 'All user scan frequencies are 6+ hours - no interference'
  END as frequency_conflict_status,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND next_scan_at < NOW()) > 0
    THEN 'Some channels are overdue - cron job should process them'
    ELSE 'All channels are up to date'
  END as overdue_status;
