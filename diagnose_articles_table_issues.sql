-- 🔧 COMPREHENSIVE ARTICLES TABLE DIAGNOSTIC
-- This script will diagnose and fix issues with the articles table

-- Step 1: Check if articles table exists and its structure
SELECT 
    '🔍 STEP 1: ARTICLES TABLE STRUCTURE' as step,
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'articles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 2: Check if articles table exists
SELECT 
    '🔍 STEP 2: TABLE EXISTENCE CHECK' as step,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'articles' AND table_schema = 'public')
        THEN '✅ Articles table exists'
        ELSE '❌ Articles table does not exist'
    END as table_status;

-- Step 3: Check RLS policies on articles table
SELECT 
    '🔍 STEP 3: RLS POLICIES CHECK' as step,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'articles' 
AND schemaname = 'public';

-- Step 4: Check if RLS is enabled on articles table
SELECT 
    '🔍 STEP 4: RLS STATUS CHECK' as step,
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'articles' 
AND schemaname = 'public';

-- Step 5: Check for specific users mentioned in the error
SELECT 
    '🔍 STEP 5: USER EXISTENCE CHECK' as step,
    'd1a7a812-bb74-4f77-809d-a6c8ca50c840' as user_id,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE id = 'd1a7a812-bb74-4f77-809d-a6c8ca50c840')
        THEN '✅ User exists in auth.users'
        ELSE '❌ User not found in auth.users'
    END as auth_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM customers WHERE user_id = 'd1a7a812-bb74-4f77-809d-a6c8ca50c840')
        THEN '✅ User exists in customers'
        ELSE '❌ User not found in customers'
    END as customer_status;

SELECT 
    '🔍 STEP 5: USER EXISTENCE CHECK' as step,
    'dfa5a38e-9bfd-4ef6-81ea-e48f2e5dc3c2' as user_id,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE id = 'dfa5a38e-9bfd-4ef6-81ea-e48f2e5dc3c2')
        THEN '✅ User exists in auth.users'
        ELSE '❌ User not found in auth.users'
    END as auth_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM customers WHERE user_id = 'dfa5a38e-9bfd-4ef6-81ea-e48f2e5dc3c2')
        THEN '✅ User exists in customers'
        ELSE '❌ User not found in customers'
    END as customer_status;

SELECT 
    '🔍 STEP 5: USER EXISTENCE CHECK' as step,
    '65517b9b-945c-4a94-8f99-e6bc2f57f511' as user_id,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE id = '65517b9b-945c-4a94-8f99-e6bc2f57f511')
        THEN '✅ User exists in auth.users'
        ELSE '❌ User not found in auth.users'
    END as auth_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM customers WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511')
        THEN '✅ User exists in customers'
        ELSE '❌ User not found in customers'
    END as customer_status;

-- Step 6: Test articles count query for each user
SELECT 
    '🔍 STEP 6: ARTICLES COUNT TEST' as step,
    'd1a7a812-bb74-4f77-809d-a6c8ca50c840' as user_id,
    (SELECT COUNT(*) FROM articles WHERE user_id = 'd1a7a812-bb74-4f77-809d-a6c8ca50c840') as articles_count;

SELECT 
    '🔍 STEP 6: ARTICLES COUNT TEST' as step,
    'dfa5a38e-9bfd-4ef6-81ea-e48f2e5dc3c2' as user_id,
    (SELECT COUNT(*) FROM articles WHERE user_id = 'dfa5a38e-9bfd-4ef6-81ea-e48f2e5dc3c2') as articles_count;

SELECT 
    '🔍 STEP 6: ARTICLES COUNT TEST' as step,
    '65517b9b-945c-4a94-8f99-e6bc2f57f511' as user_id,
    (SELECT COUNT(*) FROM articles WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511') as articles_count;

-- Step 7: Check for any articles with null user_id
SELECT 
    '🔍 STEP 7: NULL USER_ID CHECK' as step,
    COUNT(*) as articles_with_null_user_id
FROM articles 
WHERE user_id IS NULL;

-- Step 8: Check for orphaned articles (user_id not in customers table)
SELECT 
    '🔍 STEP 8: ORPHANED ARTICLES CHECK' as step,
    COUNT(*) as orphaned_articles
FROM articles a
WHERE NOT EXISTS (
    SELECT 1 FROM customers c WHERE c.user_id = a.user_id
);

-- Step 9: Check articles table permissions
SELECT 
    '🔍 STEP 9: TABLE PERMISSIONS CHECK' as step,
    grantee,
    privilege_type,
    is_grantable
FROM information_schema.role_table_grants 
WHERE table_name = 'articles' 
AND table_schema = 'public';

-- Step 10: Create articles table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT,
    excerpt TEXT,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived', 'deleted')),
    workflow_stage TEXT DEFAULT 'draft' CHECK (workflow_stage IN (
        'draft', 
        'queued_for_generation', 
        'generating_full_article', 
        'awaiting_final_approval', 
        'published', 
        'archived'
    )),
    preview_id UUID REFERENCES public.article_previews(id) ON DELETE SET NULL,
    published_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    enhanced_at TIMESTAMP WITH TIME ZONE,
    word_count INTEGER DEFAULT 0,
    reading_time_minutes INTEGER DEFAULT 0,
    seo_score INTEGER DEFAULT 0,
    engagement_score INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Step 11: Add missing columns if they don't exist
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS title TEXT,
ADD COLUMN IF NOT EXISTS content TEXT,
ADD COLUMN IF NOT EXISTS excerpt TEXT,
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'draft',
ADD COLUMN IF NOT EXISTS workflow_stage TEXT DEFAULT 'draft',
ADD COLUMN IF NOT EXISTS preview_id UUID REFERENCES public.article_previews(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS published_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS enhanced_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS word_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS reading_time_minutes INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS seo_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS engagement_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- Step 12: Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON public.articles(user_id);
CREATE INDEX IF NOT EXISTS idx_articles_status ON public.articles(status);
CREATE INDEX IF NOT EXISTS idx_articles_workflow_stage ON public.articles(workflow_stage);
CREATE INDEX IF NOT EXISTS idx_articles_created_at ON public.articles(created_at);
CREATE INDEX IF NOT EXISTS idx_articles_preview_id ON public.articles(preview_id);

-- Step 13: Enable RLS on articles table
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

-- Step 14: Create RLS policies for articles table
DROP POLICY IF EXISTS "Users can view their own articles" ON public.articles;
CREATE POLICY "Users can view their own articles" 
ON public.articles 
FOR SELECT 
TO authenticated 
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert their own articles" ON public.articles;
CREATE POLICY "Users can insert their own articles" 
ON public.articles 
FOR INSERT 
TO authenticated 
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update their own articles" ON public.articles;
CREATE POLICY "Users can update their own articles" 
ON public.articles 
FOR UPDATE 
TO authenticated 
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete their own articles" ON public.articles;
CREATE POLICY "Users can delete their own articles" 
ON public.articles 
FOR DELETE 
TO authenticated 
USING (user_id = auth.uid());

-- Step 15: Grant permissions
GRANT ALL ON public.articles TO authenticated;
GRANT ALL ON public.articles TO service_role;

-- Step 16: Final verification - test articles count again
SELECT 
    '✅ STEP 16: FINAL VERIFICATION' as step,
    'd1a7a812-bb74-4f77-809d-a6c8ca50c840' as user_id,
    (SELECT COUNT(*) FROM articles WHERE user_id = 'd1a7a812-bb74-4f77-809d-a6c8ca50c840') as articles_count,
    'Articles table should now be working' as status;

SELECT 
    '✅ STEP 16: FINAL VERIFICATION' as step,
    'dfa5a38e-9bfd-4ef6-81ea-e48f2e5dc3c2' as user_id,
    (SELECT COUNT(*) FROM articles WHERE user_id = 'dfa5a38e-9bfd-4ef6-81ea-e48f2e5dc3c2') as articles_count,
    'Articles table should now be working' as status;

SELECT 
    '✅ STEP 16: FINAL VERIFICATION' as step,
    '65517b9b-945c-4a94-8f99-e6bc2f57f511' as user_id,
    (SELECT COUNT(*) FROM articles WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511') as articles_count,
    'Articles table should now be working' as status;
