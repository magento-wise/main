-- Update articles RLS policies to remove dependency on customers table
-- Drop existing policies
DROP POLICY IF EXISTS "Users can delete their own articles" ON public.articles;
DROP POLICY IF EXISTS "Users can insert their own articles" ON public.articles;
DROP POLICY IF EXISTS "Users can manage their own articles" ON public.articles;
DROP POLICY IF EXISTS "Users can update their own articles" ON public.articles;
DROP POLICY IF EXISTS "Users can view their own articles" ON public.articles;

-- Create simplified policies that use customer_id directly
-- Note: We'll keep the customer_id field as a linking key but remove the need for the customers table

-- For insert
CREATE POLICY "Users can insert articles" ON public.articles
FOR INSERT WITH CHECK (true);

-- For select
CREATE POLICY "Users can view articles associated with their previews" ON public.articles
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.article_previews 
    WHERE article_previews.generation_article_id = articles.id 
    AND article_previews.user_id = auth.uid()
  )
);

-- For update
CREATE POLICY "Users can update articles associated with their previews" ON public.articles
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM public.article_previews 
    WHERE article_previews.generation_article_id = articles.id 
    AND article_previews.user_id = auth.uid()
  )
);

-- For delete
CREATE POLICY "Users can delete articles associated with their previews" ON public.articles
FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM public.article_previews 
    WHERE article_previews.generation_article_id = articles.id 
    AND article_previews.user_id = auth.uid()
  )
);