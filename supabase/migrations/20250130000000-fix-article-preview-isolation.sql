-- Fix article preview data isolation issue
-- This migration ensures that users can only see their own article previews

-- First, let's check if there are any article_previews without proper user_id
-- and clean them up if necessary
DELETE FROM public.article_previews 
WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM auth.users);

-- Ensure the user_id column exists and is properly set
DO $$
BEGIN
    -- Check if user_id column exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'article_previews' AND column_name = 'user_id'
    ) THEN
        -- Add user_id column if it doesn't exist
        ALTER TABLE public.article_previews ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Update any remaining article_previews to have proper user_id
-- This is a safety measure in case some records were missed
UPDATE public.article_previews 
SET user_id = (
    SELECT user_id FROM customers WHERE customers.id = article_previews.customer_id
    LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Clean up any orphaned records
DELETE FROM public.article_previews 
WHERE user_id IS NULL;

-- Drop old customer_id column if it still exists
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'article_previews' AND column_name = 'customer_id'
    ) THEN
        ALTER TABLE public.article_previews DROP COLUMN customer_id;
    END IF;
END $$;

-- Ensure RLS is enabled
ALTER TABLE public.article_previews ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies to recreate them cleanly
DROP POLICY IF EXISTS "Users can view their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can create their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can update their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can delete their own article previews" ON public.article_previews;

-- Create strict RLS policies that ensure users can only access their own data
CREATE POLICY "Users can view their own article previews" 
  ON public.article_previews 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own article previews" 
  ON public.article_previews 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own article previews" 
  ON public.article_previews 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own article previews" 
  ON public.article_previews 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add a function to verify data isolation
CREATE OR REPLACE FUNCTION verify_article_preview_isolation()
RETURNS TABLE (
    total_previews bigint,
    user_previews bigint,
    other_user_previews bigint,
    isolation_status text
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::bigint as total_previews,
        COUNT(CASE WHEN user_id = auth.uid() THEN 1 END)::bigint as user_previews,
        COUNT(CASE WHEN user_id != auth.uid() THEN 1 END)::bigint as other_user_previews,
        CASE 
            WHEN COUNT(CASE WHEN user_id != auth.uid() THEN 1 END) = 0 
            THEN 'ISOLATED' 
            ELSE 'NOT_ISOLATED' 
        END as isolation_status
    FROM public.article_previews;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION verify_article_preview_isolation() TO authenticated; 