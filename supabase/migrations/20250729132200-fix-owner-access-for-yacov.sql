-- Fix owner access for yacov@ygl.co.il
-- This migration ensures the user has proper access to platform_api_keys table

-- Step 1: Add user to owner_config table if not exists
INSERT INTO public.owner_config (
  owner_user_id,
  system_status,
  global_settings,
  created_at,
  updated_at
) VALUES (
  '65517b9b-945c-4a94-8f99-e6bc2f57f511', -- yacov@ygl.co.il user ID
  'active',
  '{}',
  NOW(),
  NOW()
) ON CONFLICT (owner_user_id) DO UPDATE SET
  system_status = 'active',
  updated_at = NOW();

-- Step 2: Ensure all platform_api_keys are accessible to the owner
-- Update any platform_api_keys that don't have a user_id to be owned by the owner
UPDATE public.platform_api_keys 
SET user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
WHERE user_id IS NULL;

-- Step 3: Verify the fix
DO $$
DECLARE
  owner_count INTEGER;
  api_keys_count INTEGER;
BEGIN
  -- Count owner_config entries
  SELECT COUNT(*) INTO owner_count
  FROM public.owner_config
  WHERE owner_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';
  
  -- Count platform_api_keys
  SELECT COUNT(*) INTO api_keys_count
  FROM public.platform_api_keys;
  
  -- Log the results
  RAISE NOTICE 'Owner access fix completed:';
  RAISE NOTICE '- Owner config entries: %', owner_count;
  RAISE NOTICE '- Platform API keys: %', api_keys_count;
  
  IF owner_count > 0 THEN
    RAISE NOTICE '✅ Owner access fixed successfully';
  ELSE
    RAISE NOTICE '❌ Owner access fix failed';
  END IF;
END $$; 