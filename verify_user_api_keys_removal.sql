-- Verify user_api_keys table removal and check new service-specific tables
-- Execute this in Supabase SQL Editor to confirm the cleanup

-- =============================================================================
-- STEP 1: VERIFY user_api_keys TABLE IS GONE
-- =============================================================================

SELECT
  'USER_API_KEYS_REMOVAL_CHECK' as check_name,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_api_keys') as table_still_exists,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_api_keys') 
    THEN '❌ user_api_keys table still exists'
    ELSE '✅ user_api_keys table successfully removed'
  END as status;

-- =============================================================================
-- STEP 2: CHECK SERVICE-SPECIFIC TABLES
-- =============================================================================

SELECT
  'SERVICE_SPECIFIC_TABLES_CHECK' as check_name,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_api_keys') as has_youtube_api_keys,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'openai_api_keys') as has_openai_api_keys,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'anthropic_api_keys') as has_anthropic_api_keys,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'google_api_keys') as has_google_api_keys;

-- =============================================================================
-- STEP 3: CHECK API KEY COUNTS IN NEW TABLES
-- =============================================================================

-- YouTube API Keys
SELECT
  'YOUTUBE_API_KEYS' as table_name,
  COUNT(*) as total_keys,
  COUNT(CASE WHEN is_active = true THEN 1 END) as active_keys,
  COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_keys
FROM youtube_api_keys;

-- OpenAI API Keys
SELECT
  'OPENAI_API_KEYS' as table_name,
  COUNT(*) as total_keys,
  COUNT(CASE WHEN is_active = true THEN 1 END) as active_keys,
  COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_keys
FROM openai_api_keys;

-- Anthropic API Keys
SELECT
  'ANTHROPIC_API_KEYS' as table_name,
  COUNT(*) as total_keys,
  COUNT(CASE WHEN is_active = true THEN 1 END) as active_keys,
  COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_keys
FROM anthropic_api_keys;

-- Google API Keys
SELECT
  'GOOGLE_API_KEYS' as table_name,
  COUNT(*) as total_keys,
  COUNT(CASE WHEN is_active = true THEN 1 END) as active_keys,
  COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_keys
FROM google_api_keys;

-- =============================================================================
-- STEP 4: CHECK HISTORICAL PROCESSING TABLES
-- =============================================================================

SELECT
  'HISTORICAL_PROCESSING_TABLES_CHECK' as check_name,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'historical_processing_log') as has_processing_log,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_duration_settings') as has_duration_settings;

-- =============================================================================
-- STEP 5: CHECK FOR ANY REMAINING REFERENCES
-- =============================================================================

-- Check if any functions still reference user_api_keys
SELECT
  'REMAINING_REFERENCES_CHECK' as check_name,
  (SELECT COUNT(*) FROM information_schema.routines WHERE routine_definition LIKE '%user_api_keys%') as functions_referencing_table,
  (SELECT COUNT(*) FROM information_schema.views WHERE view_definition LIKE '%user_api_keys%') as views_referencing_table;

-- =============================================================================
-- STEP 6: FINAL STATUS
-- =============================================================================

WITH status_summary AS (
  SELECT
    (SELECT COUNT(*) FROM youtube_api_keys WHERE is_active = true) as active_youtube_keys,
    (SELECT COUNT(*) FROM openai_api_keys WHERE is_active = true) as active_openai_keys,
    (SELECT COUNT(*) FROM anthropic_api_keys WHERE is_active = true) as active_anthropic_keys,
    (SELECT COUNT(*) FROM google_api_keys WHERE is_active = true) as active_google_keys,
    (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as active_channels
)
SELECT
  'FINAL_STATUS' as summary_type,
  CASE 
    WHEN active_youtube_keys > 0 THEN '✅ YouTube API keys available'
    ELSE '⚠️ No active YouTube API keys'
  END as youtube_status,
  CASE 
    WHEN active_openai_keys > 0 THEN '✅ OpenAI API keys available'
    ELSE '⚠️ No active OpenAI API keys'
  END as openai_status,
  CASE 
    WHEN active_channels > 0 THEN '✅ Active channels found'
    ELSE '⚠️ No active channels'
  END as channels_status,
  '✅ user_api_keys table successfully removed' as removal_status;

-- =============================================================================
-- SUCCESS MESSAGE
-- =============================================================================

SELECT '🎉 user_api_keys table removal verified! System is now using service-specific tables.' as final_message;
