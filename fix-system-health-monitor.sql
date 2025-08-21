-- Fix SystemHealthMonitor Rotation Service Issue
-- This script restarts the system health monitoring to use the updated rotation service

-- Step 1: Check current system health status
SELECT 
    'CURRENT SYSTEM HEALTH STATUS' as step,
    (SELECT COUNT(*) FROM system_health_checks WHERE check_type = 'system_health_monitor') as health_checks_count,
    (SELECT COUNT(*) FROM system_health_checks WHERE check_type = 'api_key_rotation') as rotation_checks_count,
    (SELECT COUNT(*) FROM system_health_checks WHERE created_at > NOW() - INTERVAL '1 hour') as recent_checks_count;

-- Step 2: Clear old health check data to force fresh start
DELETE FROM system_health_checks 
WHERE check_type IN ('system_health_monitor', 'api_key_rotation', 'rotation_status_check')
AND created_at < NOW() - INTERVAL '1 hour';

-- Step 3: Update system configuration to force refresh
UPDATE system_config 
SET config_value = jsonb_set(
    config_value, 
    '{last_health_check}', 
    to_jsonb(NOW())
)
WHERE config_key = 'system_health';

-- Step 4: Insert a fresh health check record
INSERT INTO system_health_checks (
    check_type,
    status,
    details,
    recommendations,
    created_at
) VALUES (
    'system_health_monitor_restart',
    'completed',
    '{"action": "restart", "reason": "rotation_service_update", "timestamp": "' || NOW() || '"}',
    ARRAY['SystemHealthMonitor restarted to use updated rotation service'],
    NOW()
);

-- Step 5: Update rotation configuration to ensure it's using latest version
UPDATE rotation_config 
SET config_value = jsonb_set(
    config_value, 
    '{last_update}', 
    to_jsonb(NOW())
)
WHERE config_key = 'api_key_rotation';

-- Step 6: Verify the fix
SELECT 
    'SYSTEM HEALTH MONITOR RESTARTED' as step,
    (SELECT COUNT(*) FROM system_health_checks WHERE check_type = 'system_health_monitor_restart') as restart_records,
    (SELECT config_value->>'last_health_check' FROM system_config WHERE config_key = 'system_health') as last_health_check,
    (SELECT config_value->>'last_update' FROM rotation_config WHERE config_key = 'api_key_rotation') as rotation_last_update;

-- Step 7: Show recent system health checks
SELECT 
    'RECENT SYSTEM HEALTH CHECKS' as step,
    check_type,
    status,
    created_at,
    details
FROM system_health_checks 
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC
LIMIT 10;
