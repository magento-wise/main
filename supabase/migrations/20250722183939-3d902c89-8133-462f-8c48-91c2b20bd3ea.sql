-- Update article_previews RLS policies to remove dependency on customers table
-- Drop existing policies
DROP POLICY IF EXISTS "Users can create their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can delete their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can update their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can view their own article previews" ON public.article_previews;

-- Create new policies that use user_id directly
CREATE POLICY "Users can create their own article previews" ON public.article_previews
FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own article previews" ON public.article_previews
FOR DELETE USING (user_id = auth.uid());

CREATE POLICY "Users can update their own article previews" ON public.article_previews
FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own article previews" ON public.article_previews
FOR SELECT USING (user_id = auth.uid());