-- 🔍 CHECK CHANNEL DELETION DATA
-- Execute this in Supabase SQL Editor to see what happens when channels are removed

-- =============================================================================
-- STEP 1: CHECK CURRENT YOUTUBE_CHANNELS DATA
-- =============================================================================

SELECT 
    'CURRENT YOUTUBE_CHANNELS' as info,
    COUNT(*) as total_channels,
    COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
    COUNT(CASE WHEN active_status = false THEN 1 END) as inactive_channels
FROM youtube_channels;

-- =============================================================================
-- STEP 2: SHOW SAMPLE CHANNELS
-- =============================================================================

SELECT 
    'SAMPLE CHANNELS' as info,
    id,
    channel_name,
    channel_id,
    channel_url,
    active_status,
    created_at,
    user_id
FROM youtube_channels 
ORDER BY created_at DESC
LIMIT 10;

-- =============================================================================
-- STEP 3: CHECK FOR REMOVED_CHANNELS TABLE
-- =============================================================================

-- Check if removed_channels table exists
SELECT 
    'REMOVED_CHANNELS TABLE CHECK' as info,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_name = 'removed_channels' 
            AND table_schema = 'public'
        ) THEN 'EXISTS'
        ELSE 'DOES NOT EXIST'
    END as table_status;

-- If table exists, show removed channels
SELECT 
    'REMOVED CHANNELS DATA' as info,
    COUNT(*) as total_removed,
    COUNT(CASE WHEN removal_reason = 'user_removed' THEN 1 END) as user_removed,
    COUNT(CASE WHEN removal_reason = 'system_removed' THEN 1 END) as system_removed
FROM removed_channels;

-- Show sample removed channels
SELECT 
    'SAMPLE REMOVED CHANNELS' as info,
    id,
    channel_name,
    channel_id,
    removal_reason,
    removed_at,
    user_id
FROM removed_channels 
ORDER BY removed_at DESC
LIMIT 10;

-- =============================================================================
-- STEP 4: CHECK RELATED DATA CLEANUP
-- =============================================================================

-- Check article_previews for orphaned data
SELECT 
    'ARTICLE_PREVIEWS ORPHANED' as info,
    COUNT(*) as orphaned_previews
FROM article_previews ap
WHERE NOT EXISTS (
    SELECT 1 FROM youtube_channels yc 
    WHERE yc.channel_name = ap.channel_name
);

-- Check articles for orphaned data
SELECT 
    'ARTICLES ORPHANED' as info,
    COUNT(*) as orphaned_articles
FROM articles a
WHERE NOT EXISTS (
    SELECT 1 FROM youtube_channels yc 
    WHERE yc.channel_name = a.channel_name
);

-- =============================================================================
-- STEP 5: CHECK DELETION FUNCTIONS
-- =============================================================================

-- Show all deletion-related functions
SELECT 
    'DELETION FUNCTIONS' as info,
    p.proname as function_name,
    pg_get_functiondef(p.oid) as function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE pg_get_functiondef(p.oid) LIKE '%delete%channel%'
   OR pg_get_functiondef(p.oid) LIKE '%remove%channel%'
   OR p.proname LIKE '%delete%'
   OR p.proname LIKE '%remove%'
AND n.nspname = 'public'
ORDER BY p.proname;

-- =============================================================================
-- STEP 6: TEST CHANNEL DELETION PROCESS
-- =============================================================================

-- Simulate what happens when a channel is deleted
DO $$
DECLARE
    test_channel_id TEXT;
    test_channel_name TEXT;
    test_user_id UUID;
    deletion_result JSON;
BEGIN
    -- Get a test channel
    SELECT channel_id, channel_name, user_id 
    INTO test_channel_id, test_channel_name, test_user_id
    FROM youtube_channels 
    LIMIT 1;
    
    IF test_channel_id IS NOT NULL THEN
        RAISE NOTICE '=== TESTING DELETION FOR CHANNEL: % ===', test_channel_name;
        
        -- Check if channel exists before deletion
        IF EXISTS (SELECT 1 FROM youtube_channels WHERE channel_id = test_channel_id) THEN
            RAISE NOTICE 'Channel exists before deletion: %', test_channel_name;
        ELSE
            RAISE NOTICE 'Channel does not exist: %', test_channel_name;
            RETURN;
        END IF;
        
        -- Try to delete the channel
        DELETE FROM youtube_channels WHERE channel_id = test_channel_id;
        
        -- Check if channel was deleted
        IF NOT EXISTS (SELECT 1 FROM youtube_channels WHERE channel_id = test_channel_id) THEN
            RAISE NOTICE '✅ Channel successfully deleted: %', test_channel_name;
        ELSE
            RAISE NOTICE '❌ Channel still exists after deletion: %', test_channel_name;
        END IF;
        
        -- Check if it was added to removed_channels
        IF EXISTS (SELECT 1 FROM removed_channels WHERE channel_id = test_channel_id) THEN
            RAISE NOTICE '✅ Channel added to removed_channels: %', test_channel_name;
        ELSE
            RAISE NOTICE '⚠️ Channel not found in removed_channels: %', test_channel_name;
        END IF;
        
    ELSE
        RAISE NOTICE '⚠️ No channels found to test deletion';
    END IF;
END $$;

-- =============================================================================
-- STEP 7: SUCCESS MESSAGE
-- =============================================================================

SELECT '🔍 CHANNEL DELETION ANALYSIS COMPLETE!' as status;
