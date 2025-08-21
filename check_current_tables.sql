-- Check current database state after restore
-- Run this in Supabase SQL Editor

-- Check all tables in public schema
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- Check if core application tables exist
SELECT 
    'youtube_channels' as table_name,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'youtube_channels') as exists
UNION ALL
SELECT 
    'article_previews' as table_name,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'article_previews') as exists
UNION ALL
SELECT 
    'customers' as table_name,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'customers') as exists
UNION ALL
SELECT 
    'owner_config' as table_name,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'owner_config') as exists
UNION ALL
SELECT 
    'youtube_api_keys' as table_name,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'youtube_api_keys') as exists
UNION ALL
SELECT 
    'articles' as table_name,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'articles') as exists
UNION ALL
SELECT 
    'videos' as table_name,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'videos') as exists;

-- Check table structures if they exist
DO $$
BEGIN
    IF EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'youtube_channels') THEN
        RAISE NOTICE 'youtube_channels table exists';
        -- Show columns
        PERFORM format('SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = ''public'' AND table_name = ''youtube_channels'' ORDER BY ordinal_position');
    ELSE
        RAISE NOTICE 'youtube_channels table does NOT exist';
    END IF;
    
    IF EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'article_previews') THEN
        RAISE NOTICE 'article_previews table exists';
    ELSE
        RAISE NOTICE 'article_previews table does NOT exist';
    END IF;
    
    IF EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'customers') THEN
        RAISE NOTICE 'customers table exists';
    ELSE
        RAISE NOTICE 'customers table does NOT exist';
    END IF;
END $$;
