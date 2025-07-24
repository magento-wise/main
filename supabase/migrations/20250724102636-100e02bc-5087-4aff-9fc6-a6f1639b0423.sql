-- SAFE MIGRATION: Migrate remaining data and drop deprecated tables (CORRECTED)
-- The platform_api_keys table is system-wide, so we'll only migrate system keys

-- First, let's create a backup of the data we're about to migrate
CREATE TABLE IF NOT EXISTS youtube_api_keys_backup AS SELECT * FROM youtube_api_keys;
CREATE TABLE IF NOT EXISTS user_api_keys_backup AS SELECT * FROM user_api_keys;

-- Migrate only system-level YouTube API keys to platform_api_keys (avoiding duplicates)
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
    WHEN y.is_active = true THEN 'active'
    ELSE 'inactive'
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

-- Log migration statistics before dropping
DO $$
DECLARE
  youtube_count INTEGER;
  user_count INTEGER;
  platform_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO youtube_count FROM youtube_api_keys;
  SELECT COUNT(*) INTO user_count FROM user_api_keys;
  SELECT COUNT(*) INTO platform_count FROM platform_api_keys WHERE provider = 'youtube';
  
  RAISE NOTICE 'Migration Summary:';
  RAISE NOTICE '- youtube_api_keys table had % records', youtube_count;
  RAISE NOTICE '- user_api_keys table had % records', user_count;
  RAISE NOTICE '- platform_api_keys table now has % YouTube records', platform_count;
  RAISE NOTICE 'NOTE: User-specific API keys were not migrated as platform_api_keys is system-wide';
END $$;

-- Drop the deprecated tables with CASCADE to handle dependencies
-- These tables are no longer used after the API key standardization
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
    'tables_dropped', ARRAY['youtube_api_keys', 'user_api_keys'],
    'note', 'API key system standardized to use platform_api_keys exclusively'
  )
);