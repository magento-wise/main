-- SAFE MIGRATION: Migrate remaining data and drop deprecated tables (FIXED)
-- Step 1: Migrate any remaining data from youtube_api_keys to platform_api_keys

-- First, let's create a backup of the data we're about to migrate
CREATE TABLE IF NOT EXISTS youtube_api_keys_backup AS SELECT * FROM youtube_api_keys;
CREATE TABLE IF NOT EXISTS user_api_keys_backup AS SELECT * FROM user_api_keys;

-- Migrate YouTube API keys to platform_api_keys (avoiding duplicates)
INSERT INTO platform_api_keys (
  provider,
  api_key,
  status,
  daily_quota_limit,
  daily_quota_used,
  error_count,
  last_used_at,
  source_module,
  notes,
  created_at,
  updated_at
)
SELECT DISTINCT
  'youtube' as provider,
  y.api_key,
  CASE 
    WHEN y.is_active = true THEN 'active'::text
    ELSE 'inactive'::text
  END as status,
  COALESCE(y.daily_quota_limit, 10000) as daily_quota_limit,
  COALESCE(y.daily_quota_used, 0) as daily_quota_used,
  COALESCE(y.error_count, 0) as error_count,
  y.last_used_at,
  'legacy_migration' as source_module,
  'Migrated from youtube_api_keys table' as notes,
  y.created_at,
  y.updated_at
FROM youtube_api_keys y
WHERE NOT EXISTS (
  SELECT 1 FROM platform_api_keys p 
  WHERE p.api_key = y.api_key AND p.provider = 'youtube'
)
AND y.api_key IS NOT NULL;

-- Migrate user API keys (YouTube ones) to platform_api_keys
INSERT INTO platform_api_keys (
  user_id,
  provider,
  api_key,
  status,
  daily_quota_limit,
  daily_quota_used,
  source_module,
  notes,
  created_at,
  updated_at
)
SELECT DISTINCT
  u.user_id,
  u.api_provider as provider,
  u.api_key,
  CASE 
    WHEN u.is_active = true THEN 'active'::text
    ELSE 'inactive'::text
  END as status,
  10000 as daily_quota_limit, -- Default quota
  COALESCE(u.usage_count, 0) as daily_quota_used,
  'user_migration' as source_module,
  COALESCE(u.api_name, 'Migrated from user_api_keys table') as notes,
  u.created_at,
  u.updated_at
FROM user_api_keys u
WHERE u.api_provider IN ('youtube', 'openai', 'anthropic', 'claude')
AND NOT EXISTS (
  SELECT 1 FROM platform_api_keys p 
  WHERE p.api_key = u.api_key AND p.provider = u.api_provider AND p.user_id = u.user_id
)
AND u.api_key IS NOT NULL;

-- Step 2: Drop the deprecated tables with CASCADE to handle dependencies
DROP TABLE IF EXISTS youtube_api_keys CASCADE;
DROP TABLE IF EXISTS user_api_keys CASCADE;

-- Log the successful migration
INSERT INTO audit_log (action, table_name, user_id, new_values)
VALUES (
  'deprecated_tables_dropped',
  'youtube_api_keys,user_api_keys',
  NULL,
  jsonb_build_object(
    'migration_date', NOW(),
    'backup_tables_created', true,
    'tables_dropped', ARRAY['youtube_api_keys', 'user_api_keys']
  )
);