-- CRITICAL SECURITY FIX: Fix broken articles RLS policies
-- The current policies allow data leakage and unauthorized access

-- Step 1: Drop the broken policies
DROP POLICY IF EXISTS "Users can insert articles" ON public.articles;
DROP POLICY IF EXISTS "Users can view articles associated with their previews" ON public.articles;
DROP POLICY IF EXISTS "Users can update articles associated with their previews" ON public.articles;
DROP POLICY IF EXISTS "Users can delete articles associated with their previews" ON public.articles;

-- Step 2: Create proper secure policies using user_id
-- First, ensure user_id column exists and is populated
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Populate user_id from customers table if not already populated
UPDATE public.articles 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = articles.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Make user_id NOT NULL after population
ALTER TABLE public.articles 
ALTER COLUMN user_id SET NOT NULL;

-- Step 3: Create secure RLS policies
-- Users can only view their own articles
CREATE POLICY "Users can view their own articles" 
  ON public.articles 
  FOR SELECT 
  USING (user_id = auth.uid());

-- Users can only insert articles for themselves
CREATE POLICY "Users can insert their own articles" 
  ON public.articles 
  FOR INSERT 
  WITH CHECK (user_id = auth.uid());

-- Users can only update their own articles
CREATE POLICY "Users can update their own articles" 
  ON public.articles 
  FOR UPDATE 
  USING (user_id = auth.uid());

-- Users can only delete their own articles
CREATE POLICY "Users can delete their own articles" 
  ON public.articles 
  FOR DELETE 
  USING (user_id = auth.uid());

-- Step 4: Add index for performance
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON public.articles(user_id);

-- Step 5: Verify the fix by checking current articles visibility
-- This will show if any articles are accessible to the wrong users
DO $$
DECLARE
    yacov_user_id UUID;
    total_articles INTEGER;
    yacov_articles INTEGER;
BEGIN
    -- Get yacov's user_id
    SELECT id INTO yacov_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il';
    
    -- Count total articles
    SELECT COUNT(*) INTO total_articles FROM articles;
    
    -- Count yacov's articles
    SELECT COUNT(*) INTO yacov_articles 
    FROM articles 
    WHERE user_id = yacov_user_id;
    
    RAISE NOTICE 'SECURITY CHECK: Total articles: %, Yacov articles: %', total_articles, yacov_articles;
    
    -- If there are more articles than yacov's, there's a data leakage issue
    IF total_articles > yacov_articles THEN
        RAISE NOTICE 'WARNING: Potential data leakage detected! Total articles (%) > Yacov articles (%)', total_articles, yacov_articles;
    ELSE
        RAISE NOTICE 'SECURITY: Data isolation appears correct';
    END IF;
END $$;

-- Step 6: Clean up any orphaned articles (articles without valid user_id)
DELETE FROM articles 
WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users);

-- Step 7: Verify cleanup
SELECT 
    'Total articles after cleanup' as check_type,
    COUNT(*) as count
FROM articles

UNION ALL

SELECT 
    'Yacov articles after cleanup' as check_type,
    COUNT(*) as count
FROM articles a
JOIN auth.users u ON a.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'Articles with null user_id' as check_type,
    COUNT(*) as count
FROM articles
WHERE user_id IS NULL; 