-- Fix YouTube API Key RLS Access Issues
-- This migration ensures that YouTube API keys are accessible to the current user

-- Step 1: Ensure current user is in owner_config (if not already)
INSERT INTO public.owner_config (owner_user_id, system_status, created_at, updated_at)
SELECT 
  '7e8fedee-58bf-44a7-a8eb-de776671a510' as owner_user_id,
  'active' as system_status,
  NOW() as created_at,
  NOW() as updated_at
WHERE NOT EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = '7e8fedee-58bf-44a7-a8eb-de776671a510'
);

-- Step 2: Update platform_api_keys to assign user_id to the owner
-- This ensures RLS policies allow access to YouTube API keys
UPDATE public.platform_api_keys 
SET user_id = '7e8fedee-58bf-44a7-a8eb-de776671a510'
WHERE provider IN ('youtube', 'youtube_v3', 'youtube_data', 'youtube_personal', 'youtube_premium', 'youtube_business', 'youtube_backup')
  AND user_id IS NULL;

-- Step 3: Verify the fix by checking key counts
DO $$
DECLARE
  total_keys INTEGER;
  keys_with_user_id INTEGER;
  owner_config_count INTEGER;
BEGIN
  -- Count total YouTube keys
  SELECT COUNT(*) INTO total_keys 
  FROM public.platform_api_keys 
  WHERE provider IN ('youtube', 'youtube_v3', 'youtube_data', 'youtube_personal', 'youtube_premium', 'youtube_business', 'youtube_backup');
  
  -- Count keys with user_id assigned
  SELECT COUNT(*) INTO keys_with_user_id 
  FROM public.platform_api_keys 
  WHERE provider IN ('youtube', 'youtube_v3', 'youtube_data', 'youtube_personal', 'youtube_premium', 'youtube_business', 'youtube_backup')
    AND user_id IS NOT NULL;
  
  -- Count owner_config entries
  SELECT COUNT(*) INTO owner_config_count 
  FROM public.owner_config;
  
  RAISE NOTICE 'YouTube Key RLS Fix Summary:';
  RAISE NOTICE '- Total YouTube keys: %', total_keys;
  RAISE NOTICE '- Keys with user_id assigned: %', keys_with_user_id;
  RAISE NOTICE '- Owner config entries: %', owner_config_count;
  
  IF keys_with_user_id = total_keys AND owner_config_count > 0 THEN
    RAISE NOTICE '✅ RLS access should now work correctly';
  ELSE
    RAISE NOTICE '⚠️ Some keys may still have RLS issues';
  END IF;
END $$;

-- Step 4: Log the migration
INSERT INTO public.system_migrations (
  migration_name,
  migration_type,
  description,
  applied_at,
  status
) VALUES (
  'fix_youtube_key_rls_access',
  'security_fix',
  'Fixed RLS access issues for YouTube API keys by ensuring proper user assignment and owner configuration',
  NOW(),
  'completed'
); 