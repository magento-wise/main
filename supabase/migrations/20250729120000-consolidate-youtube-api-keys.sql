-- Consolidate all YouTube API keys into platform_api_keys table
-- This migration will merge keys from all sources into a single table

-- Step 1: Create backup tables for safety
CREATE TABLE IF NOT EXISTS youtube_api_keys_backup AS SELECT * FROM youtube_api_keys;
CREATE TABLE IF NOT EXISTS user_api_keys_youtube_backup AS SELECT * FROM user_api_keys WHERE api_provider LIKE 'youtube%';
CREATE TABLE IF NOT EXISTS external_api_keys_youtube_backup AS SELECT * FROM external_api_keys WHERE provider = 'youtube';

-- Step 2: Migrate YouTube keys from user_api_keys to platform_api_keys
INSERT INTO platform_api_keys (
  provider,
  api_key,
  status,
  daily_quota_limit,
  daily_quota_used,
  error_count,
  last_used_at,
  priority,
  is_fallback,
  source_module,
  notes,
  created_at,
  updated_at
)
SELECT DISTINCT
  'youtube' as provider,
  uak.api_key,
  CASE 
    WHEN uak.is_active = true THEN 'active'
    ELSE 'disabled'
  END as status,
  COALESCE(uak.daily_limit, 10000) as daily_quota_limit,
  COALESCE(uak.daily_usage, 0) as daily_quota_used,
  COALESCE(uak.error_count, 0) as error_count,
  uak.last_used_at,
  2 as priority, -- Higher priority than legacy keys
  false as is_fallback,
  'user_api_keys_migration' as source_module,
  COALESCE(uak.api_name, 'Migrated from user_api_keys') as notes,
  uak.created_at,
  uak.updated_at
FROM user_api_keys uak
WHERE uak.api_provider LIKE 'youtube%'
  AND uak.api_key IS NOT NULL 
  AND uak.api_key != ''
  AND NOT EXISTS (
    SELECT 1 FROM platform_api_keys pak 
    WHERE pak.api_key = uak.api_key 
    AND pak.provider = 'youtube'
  );

-- Step 3: Migrate YouTube keys from external_api_keys to platform_api_keys
INSERT INTO platform_api_keys (
  provider,
  api_key,
  status,
  daily_quota_limit,
  daily_quota_used,
  error_count,
  last_used_at,
  priority,
  is_fallback,
  source_module,
  notes,
  created_at,
  updated_at
)
SELECT DISTINCT
  'youtube' as provider,
  eak.api_key,
  CASE 
    WHEN eak.status = 'active' THEN 'active'
    ELSE 'disabled'
  END as status,
  COALESCE(eak.daily_limit, 10000) as daily_quota_limit,
  COALESCE(eak.daily_usage, 0) as daily_quota_used,
  COALESCE(eak.error_count, 0) as error_count,
  eak.last_used_at,
  3 as priority, -- Lower priority than user keys
  true as is_fallback,
  'external_api_keys_migration' as source_module,
  'Migrated from external_api_keys' as notes,
  eak.created_at,
  eak.updated_at
FROM external_api_keys eak
WHERE eak.provider = 'youtube'
  AND eak.api_key IS NOT NULL 
  AND eak.api_key != ''
  AND NOT EXISTS (
    SELECT 1 FROM platform_api_keys pak 
    WHERE pak.api_key = eak.api_key 
    AND pak.provider = 'youtube'
  );

-- Step 4: Migrate any remaining keys from youtube_api_keys to platform_api_keys
INSERT INTO platform_api_keys (
  provider,
  api_key,
  status,
  daily_quota_limit,
  daily_quota_used,
  error_count,
  last_used_at,
  priority,
  is_fallback,
  source_module,
  notes,
  created_at,
  updated_at
)
SELECT DISTINCT
  'youtube' as provider,
  yak.api_key,
  CASE 
    WHEN yak.is_active = true THEN 'active'
    ELSE 'disabled'
  END as status,
  COALESCE(yak.daily_quota_limit, 10000) as daily_quota_limit,
  COALESCE(yak.daily_quota_used, 0) as daily_quota_used,
  COALESCE(yak.error_count, 0) as error_count,
  yak.last_used_at,
  1 as priority, -- Lowest priority for legacy keys
  true as is_fallback,
  'youtube_api_keys_migration' as source_module,
  'Migrated from youtube_api_keys table' as notes,
  yak.created_at,
  yak.updated_at
FROM youtube_api_keys yak
WHERE yak.api_key IS NOT NULL 
  AND yak.api_key != ''
  AND NOT EXISTS (
    SELECT 1 FROM platform_api_keys pak 
    WHERE pak.api_key = yak.api_key 
    AND pak.provider = 'youtube'
  );

-- Step 5: Update rotation status for all migrated keys
UPDATE platform_api_keys 
SET rotation_status = CASE 
  WHEN status = 'active' AND daily_quota_used < (daily_quota_limit * 0.9) THEN 'in_use'
  WHEN status = 'active' AND daily_quota_used >= (daily_quota_limit * 0.9) THEN 'cooldown'
  WHEN status IN ('failed', 'disabled') THEN 'excluded'
  ELSE 'in_use'
END
WHERE provider = 'youtube' AND rotation_status IS NULL;

-- Step 6: Log migration statistics
DO $$
DECLARE
  user_count INTEGER;
  external_count INTEGER;
  youtube_count INTEGER;
  platform_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO user_count FROM user_api_keys_youtube_backup;
  SELECT COUNT(*) INTO external_count FROM external_api_keys_youtube_backup;
  SELECT COUNT(*) INTO youtube_count FROM youtube_api_keys_backup;
  SELECT COUNT(*) INTO platform_count FROM platform_api_keys WHERE provider = 'youtube';
  
  RAISE NOTICE 'YouTube API Key Consolidation Summary:';
  RAISE NOTICE '- user_api_keys had % YouTube records', user_count;
  RAISE NOTICE '- external_api_keys had % YouTube records', external_count;
  RAISE NOTICE '- youtube_api_keys had % records', youtube_count;
  RAISE NOTICE '- platform_api_keys now has % YouTube records', platform_count;
  RAISE NOTICE 'All YouTube API keys have been consolidated into platform_api_keys table';
END $$;

-- Step 7: Create a view for easy access to all YouTube keys
CREATE OR REPLACE VIEW public.youtube_api_keys_unified AS
SELECT 
  id,
  api_key,
  status,
  daily_quota_used,
  daily_quota_limit,
  error_count,
  last_used_at,
  priority,
  is_fallback,
  source_module,
  notes,
  rotation_status,
  created_at,
  updated_at
FROM platform_api_keys 
WHERE provider = 'youtube'
ORDER BY priority ASC, daily_quota_used ASC;

-- Step 8: Add RLS policy for the unified view
ALTER TABLE public.youtube_api_keys_unified ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner can view unified YouTube API keys" 
ON public.youtube_api_keys_unified 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM owner_config 
  WHERE owner_user_id = auth.uid()
));

-- Step 9: Update the UnifiedYouTubeKeyDetector to use only platform_api_keys
-- (This will be done in the application code)

-- Step 10: Clean up old tables (commented out for safety - uncomment after testing)
-- DROP TABLE IF EXISTS youtube_api_keys;
-- DROP VIEW IF EXISTS rotation_api_keys;

-- Step 11: Create function to get YouTube API key statistics
CREATE OR REPLACE FUNCTION get_youtube_api_key_stats()
RETURNS TABLE (
  total_keys INTEGER,
  active_keys INTEGER,
  disabled_keys INTEGER,
  failed_keys INTEGER,
  total_quota_used BIGINT,
  total_quota_limit BIGINT,
  avg_quota_usage DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_keys,
    COUNT(*) FILTER (WHERE status = 'active')::INTEGER as active_keys,
    COUNT(*) FILTER (WHERE status = 'disabled')::INTEGER as disabled_keys,
    COUNT(*) FILTER (WHERE status = 'failed')::INTEGER as failed_keys,
    SUM(daily_quota_used)::BIGINT as total_quota_used,
    SUM(daily_quota_limit)::BIGINT as total_quota_limit,
    ROUND(AVG(daily_quota_used::DECIMAL / NULLIF(daily_quota_limit, 0) * 100), 2) as avg_quota_usage
  FROM platform_api_keys 
  WHERE provider = 'youtube';
END;
$$ LANGUAGE plpgsql; 