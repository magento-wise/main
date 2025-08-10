-- Fix Database and Authentication Issues
-- This script resolves authentication problems and disables RLS policies

-- 1. Create missing parse_duration_to_seconds function
CREATE OR REPLACE FUNCTION parse_duration_to_seconds(duration_text TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_seconds INTEGER := 0;
  v_matches TEXT[];
BEGIN
  -- Handle ISO 8601 duration format (PT1H2M3S)
  IF duration_text ~ '^PT' THEN
    -- Extract hours, minutes, seconds
    v_matches := regexp_matches(duration_text, 'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?');
    
    IF array_length(v_matches, 1) >= 3 THEN
      v_seconds := COALESCE(v_matches[1]::INTEGER, 0) * 3600 + 
                   COALESCE(v_matches[2]::INTEGER, 0) * 60 + 
                   COALESCE(v_matches[3]::INTEGER, 0);
    END IF;
  ELSE
    -- Try to parse as simple integer (seconds)
    BEGIN
      v_seconds := duration_text::INTEGER;
    EXCEPTION WHEN OTHERS THEN
      v_seconds := 0;
    END;
  END IF;
  
  RETURN v_seconds;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO service_role;

-- 2. Create customers table with user_id if it doesn't exist
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  company_name TEXT,
  timezone TEXT DEFAULT 'UTC',
  wordpress_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create youtube_channels table with user_id if it doesn't exist
CREATE TABLE IF NOT EXISTS youtube_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  channel_url TEXT NOT NULL,
  channel_name TEXT,
  channel_id TEXT,
  subscriber_count INTEGER DEFAULT 0,
  video_count INTEGER DEFAULT 0,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  monitoring_enabled BOOLEAN DEFAULT true,
  last_checked TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  next_scan_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '12 hours'),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Create articles table with user_id if it doesn't exist
CREATE TABLE IF NOT EXISTS articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT,
  excerpt TEXT,
  status TEXT DEFAULT 'draft',
  video_id TEXT,
  video_title TEXT,
  video_url TEXT,
  featured_image_url TEXT,
  wordpress_post_id INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  published_at TIMESTAMP WITH TIME ZONE,
  analytics_data JSONB DEFAULT '{}',
  workflow_stage TEXT DEFAULT 'draft',
  banner_id TEXT,
  enhanced_by TEXT,
  enhanced_at TIMESTAMP WITH TIME ZONE,
  auto_publish_enabled BOOLEAN DEFAULT false,
  approved_at TIMESTAMP WITH TIME ZONE
);

-- 5. Add unique constraint on customers.user_id
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'customers_user_id_unique'
    ) THEN
        ALTER TABLE customers ADD CONSTRAINT customers_user_id_unique UNIQUE (user_id);
    END IF;
END $$;

-- 6. Create basic indexes
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON customers(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_active ON youtube_channels(is_active);
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON articles(user_id);
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status);

-- 7. Create missing customer records for existing users
INSERT INTO customers (user_id, email, full_name, created_at, updated_at)
SELECT 
    u.id,
    u.email,
    COALESCE(u.raw_user_meta_data->>'full_name', u.email),
    u.created_at,
    u.updated_at
FROM auth.users u
LEFT JOIN customers c ON u.id = c.user_id
WHERE c.user_id IS NULL
ON CONFLICT (user_id) DO NOTHING;

-- 8. DISABLE ALL RLS POLICIES ACROSS THE ENTIRE APPLICATION

-- Disable RLS on all tables in public schema
DO $$
DECLARE
    table_record RECORD;
BEGIN
    RAISE NOTICE 'Disabling RLS on all tables in public schema...';
    
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname = 'public'
        AND rowsecurity = true
        AND tablename NOT LIKE 'pg_%'
        AND tablename NOT LIKE 'information_schema%'
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE %I.%I DISABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
            RAISE NOTICE '✓ Disabled RLS on public.%', table_record.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '✗ Error disabling RLS on public.%: %', table_record.tablename, SQLERRM;
        END;
    END LOOP;
END $$;

-- Disable RLS on all tables in auth schema
DO $$
DECLARE
    table_record RECORD;
BEGIN
    RAISE NOTICE 'Disabling RLS on all tables in auth schema...';
    
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname = 'auth'
        AND rowsecurity = true
        AND tablename NOT LIKE 'pg_%'
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE %I.%I DISABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
            RAISE NOTICE '✓ Disabled RLS on auth.%', table_record.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '✗ Error disabling RLS on auth.%: %', table_record.tablename, SQLERRM;
        END;
    END LOOP;
END $$;

-- Disable RLS on all tables in storage schema
DO $$
DECLARE
    table_record RECORD;
BEGIN
    RAISE NOTICE 'Disabling RLS on all tables in storage schema...';
    
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname = 'storage'
        AND rowsecurity = true
        AND tablename NOT LIKE 'pg_%'
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE %I.%I DISABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
            RAISE NOTICE '✓ Disabled RLS on storage.%', table_record.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '✗ Error disabling RLS on storage.%: %', table_record.tablename, SQLERRM;
        END;
    END LOOP;
END $$;

-- 9. Grant full permissions to service_role
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA storage TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA storage TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA storage TO service_role;

-- 10. Grant full permissions to authenticated users
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA auth TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA storage TO authenticated;

-- 11. Grant full permissions to anon users
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO anon;

-- 12. Verify everything is working
SELECT 'Database Setup Complete' as status;

-- Test function
SELECT 'parse_duration_to_seconds function' as test_name,
       CASE WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'parse_duration_to_seconds') THEN 'CREATED' ELSE 'MISSING' END as status;

-- Test tables
SELECT 'customers table' as table_name,
       CASE WHEN EXISTS (SELECT 1 FROM customers LIMIT 1) THEN 'ACCESSIBLE' ELSE 'NOT ACCESSIBLE' END as status;

SELECT 'youtube_channels table' as table_name,
       CASE WHEN EXISTS (SELECT 1 FROM youtube_channels LIMIT 1) THEN 'ACCESSIBLE' ELSE 'NOT ACCESSIBLE' END as status;

SELECT 'articles table' as table_name,
       CASE WHEN EXISTS (SELECT 1 FROM articles LIMIT 1) THEN 'ACCESSIBLE' ELSE 'NOT ACCESSIBLE' END as status;

-- Test auth access
SELECT 'auth.users table' as table_name,
       CASE WHEN EXISTS (SELECT 1 FROM auth.users LIMIT 1) THEN 'ACCESSIBLE' ELSE 'NOT ACCESSIBLE' END as status;

-- Show RLS status
SELECT 'RLS Status Summary' as summary_type,
       COUNT(*) as total_tables,
       COUNT(CASE WHEN rowsecurity THEN 1 END) as tables_with_rls_enabled,
       COUNT(CASE WHEN NOT rowsecurity THEN 1 END) as tables_with_rls_disabled
FROM pg_tables 
WHERE schemaname IN ('public', 'auth', 'storage')
AND tablename NOT LIKE 'pg_%'
AND tablename NOT LIKE 'information_schema%';

-- Show user count
SELECT 'User Count' as info_type,
       COUNT(*) as total_users,
       COUNT(CASE WHEN email_confirmed_at IS NOT NULL THEN 1 END) as confirmed_users
FROM auth.users;
