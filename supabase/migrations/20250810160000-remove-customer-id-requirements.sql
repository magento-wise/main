-- Remove customer_id requirements from tables
-- This migration makes customer_id optional or drops it where appropriate
-- Date: 2025-08-10

-- Step 1: Make customer_id optional in youtube_channels table
ALTER TABLE public.youtube_channels 
ALTER COLUMN customer_id DROP NOT NULL;

-- Step 2: Make customer_id optional in articles table  
ALTER TABLE public.articles 
ALTER COLUMN customer_id DROP NOT NULL;

-- Step 3: Make customer_id optional in article_banners table
ALTER TABLE public.article_banners 
ALTER COLUMN customer_id DROP NOT NULL;

-- Step 4: Make customer_id optional in article_previews table
ALTER TABLE public.article_previews 
ALTER COLUMN customer_id DROP NOT NULL;

-- Step 5: Update RLS policies to work with user_id instead of customer_id
-- Drop old policies that reference customer_id
DROP POLICY IF EXISTS "Users can view their own youtube channels" ON public.youtube_channels;
DROP POLICY IF EXISTS "Users can update their own youtube channels" ON public.youtube_channels;
DROP POLICY IF EXISTS "Users can insert their own youtube channels" ON public.youtube_channels;

-- Create new policies based on user_id
CREATE POLICY "Users can view their own youtube channels" 
ON public.youtube_channels FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own youtube channels" 
ON public.youtube_channels FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own youtube channels" 
ON public.youtube_channels FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Step 6: Update articles policies
DROP POLICY IF EXISTS "Users can view their own articles" ON public.articles;
DROP POLICY IF EXISTS "Users can update their own articles" ON public.articles;
DROP POLICY IF EXISTS "Users can insert their own articles" ON public.articles;

CREATE POLICY "Users can view their own articles" 
ON public.articles FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own articles" 
ON public.articles FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own articles" 
ON public.articles FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Step 7: Update article_banners policies
DROP POLICY IF EXISTS "Users can view their own article banners" ON public.article_banners;
DROP POLICY IF EXISTS "Users can update their own article banners" ON public.article_banners;
DROP POLICY IF EXISTS "Users can insert their own article banners" ON public.article_banners;

CREATE POLICY "Users can view their own article banners" 
ON public.article_banners FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own article banners" 
ON public.article_banners FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own article banners" 
ON public.article_banners FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Step 8: Update article_previews policies
DROP POLICY IF EXISTS "Users can view their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can update their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can insert their own article previews" ON public.article_previews;

CREATE POLICY "Users can view their own article previews" 
ON public.article_previews FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own article previews" 
ON public.article_previews FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own article previews" 
ON public.article_previews FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Step 9: Add service role policies for admin access
CREATE POLICY "Service role can access all data" 
ON public.youtube_channels FOR ALL 
USING (auth.role() = 'service_role');

CREATE POLICY "Service role can access all data" 
ON public.articles FOR ALL 
USING (auth.role() = 'service_role');

CREATE POLICY "Service role can access all data" 
ON public.article_banners FOR ALL 
USING (auth.role() = 'service_role');

CREATE POLICY "Service role can access all data" 
ON public.article_previews FOR ALL 
USING (auth.role() = 'service_role');

-- Step 10: Log the migration
INSERT INTO public.migration_log (migration_name, applied_at, status) 
VALUES ('20250810160000-remove-customer-id-requirements', NOW(), 'completed')
ON CONFLICT (migration_name) DO UPDATE SET 
  applied_at = NOW(),
  status = 'completed';
