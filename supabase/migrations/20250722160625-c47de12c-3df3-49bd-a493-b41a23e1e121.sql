-- Consolidate all YouTube API keys into platform_api_keys table
-- This migration will merge keys from youtube_api_keys and ensure proper sync from user_api_keys

-- First, migrate any remaining keys from youtube_api_keys to platform_api_keys
INSERT INTO platform_api_keys (
  provider,
  api_key,
  daily_quota_limit,
  daily_quota_used,
  error_count,
  status,
  priority,
  last_used_at,
  is_fallback,
  source_module,
  notes,
  created_at,
  updated_at
)
SELECT DISTINCT
  'youtube' as provider,
  yk.api_key,
  COALESCE(yk.daily_quota_limit, 10000) as daily_quota_limit,
  COALESCE(yk.daily_quota_used, 0) as daily_quota_used,
  COALESCE(yk.error_count, 0) as error_count,
  CASE 
    WHEN yk.is_active = true THEN 'active'::api_key_status
    ELSE 'disabled'::api_key_status
  END as status,
  1 as priority,
  yk.last_used_at,
  true as is_fallback, -- Mark as fallback since they're from legacy table
  'youtube_api_keys_migration' as source_module,
  'Migrated from youtube_api_keys table' as notes,
  yk.created_at,
  yk.updated_at
FROM youtube_api_keys yk
WHERE yk.api_key IS NOT NULL 
  AND yk.api_key != ''
  AND NOT EXISTS (
    SELECT 1 FROM platform_api_keys pak 
    WHERE pak.api_key = yk.api_key 
    AND pak.provider = 'youtube'
  );

-- Migrate active user YouTube keys to platform_api_keys if not already there
INSERT INTO platform_api_keys (
  provider,
  api_key,
  daily_quota_limit,
  daily_quota_used,
  error_count,
  status,
  priority,
  is_fallback,
  source_module,
  notes,
  created_at,
  updated_at
)
SELECT DISTINCT
  'youtube' as provider,
  uk.api_key,
  10000 as daily_quota_limit,
  0 as daily_quota_used,
  0 as error_count,
  CASE 
    WHEN uk.is_active = true THEN 'active'::api_key_status
    ELSE 'disabled'::api_key_status
  END as status,
  2 as priority, -- Higher priority than legacy keys
  false as is_fallback,
  'user_api_keys_sync' as source_module,
  'User-provided YouTube API key' as notes,
  uk.created_at,
  uk.updated_at
FROM user_api_keys uk
WHERE uk.api_provider IN ('youtube', 'youtube_personal', 'youtube_premium', 'youtube_business', 'youtube_backup')
  AND uk.api_key IS NOT NULL 
  AND uk.api_key != ''
  AND NOT EXISTS (
    SELECT 1 FROM platform_api_keys pak 
    WHERE pak.api_key = uk.api_key 
    AND pak.provider = 'youtube'
  );

-- Update any existing platform_api_keys that might be disabled to active if they have user equivalents
UPDATE platform_api_keys 
SET 
  status = 'active'::api_key_status,
  priority = 2,
  is_fallback = false,
  source_module = 'user_api_keys_sync',
  updated_at = NOW()
WHERE provider = 'youtube' 
  AND api_key IN (
    SELECT api_key FROM user_api_keys 
    WHERE api_provider IN ('youtube', 'youtube_personal', 'youtube_premium', 'youtube_business', 'youtube_backup')
    AND is_active = true
  );

-- Create a function to automatically sync user YouTube keys to platform_api_keys
CREATE OR REPLACE FUNCTION sync_youtube_keys_to_platform()
RETURNS TRIGGER AS $$
BEGIN
  -- Handle INSERT and UPDATE of user_api_keys
  IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') AND 
     NEW.api_provider IN ('youtube', 'youtube_personal', 'youtube_premium', 'youtube_business', 'youtube_backup') THEN
    
    -- Insert or update in platform_api_keys
    INSERT INTO platform_api_keys (
      provider,
      api_key,
      daily_quota_limit,
      daily_quota_used,
      error_count,
      status,
      priority,
      is_fallback,
      source_module,
      notes,
      created_at,
      updated_at
    ) VALUES (
      'youtube',
      NEW.api_key,
      10000,
      0,
      0,
      CASE WHEN NEW.is_active THEN 'active'::api_key_status ELSE 'disabled'::api_key_status END,
      2,
      false,
      'user_api_keys_sync',
      'Auto-synced from user API keys',
      NOW(),
      NOW()
    )
    ON CONFLICT (api_key) 
    DO UPDATE SET
      status = CASE WHEN NEW.is_active THEN 'active'::api_key_status ELSE 'disabled'::api_key_status END,
      priority = 2,
      is_fallback = false,
      source_module = 'user_api_keys_sync',
      updated_at = NOW();
  END IF;

  -- Handle DELETE
  IF TG_OP = 'DELETE' AND 
     OLD.api_provider IN ('youtube', 'youtube_personal', 'youtube_premium', 'youtube_business', 'youtube_backup') THEN
    
    -- Remove from platform_api_keys if it was user-provided
    DELETE FROM platform_api_keys 
    WHERE api_key = OLD.api_key 
      AND provider = 'youtube' 
      AND source_module = 'user_api_keys_sync';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically sync YouTube keys
DROP TRIGGER IF EXISTS sync_youtube_keys_trigger ON user_api_keys;
CREATE TRIGGER sync_youtube_keys_trigger
  AFTER INSERT OR UPDATE OR DELETE ON user_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION sync_youtube_keys_to_platform();

-- Drop the old youtube_api_keys table after migration (commented out for safety)
-- DROP TABLE IF EXISTS youtube_api_keys;

-- Show final count of YouTube keys in platform_api_keys
SELECT 
  COUNT(*) as total_youtube_keys,
  COUNT(*) FILTER (WHERE status = 'active') as active_keys,
  COUNT(*) FILTER (WHERE is_fallback = true) as fallback_keys,
  COUNT(*) FILTER (WHERE source_module = 'user_api_keys_sync') as user_provided_keys
FROM platform_api_keys 
WHERE provider = 'youtube';