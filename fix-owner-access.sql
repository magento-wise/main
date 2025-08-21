-- Fix Owner Access for yacov@ygl.co.il
-- Run this SQL directly in the Supabase Dashboard SQL Editor

-- Step 1: Add user to owner_config table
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

-- Step 2: Update platform_api_keys to be owned by this user
UPDATE public.platform_api_keys 
SET user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
WHERE user_id IS NULL;

-- Step 3: Verify the fix
SELECT 
  'Owner Access Fix Results' as status,
  (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511') as owner_config_entries,
  (SELECT COUNT(*) FROM public.platform_api_keys WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511') as api_keys_owned,
  (SELECT COUNT(*) FROM public.platform_api_keys) as total_api_keys; 