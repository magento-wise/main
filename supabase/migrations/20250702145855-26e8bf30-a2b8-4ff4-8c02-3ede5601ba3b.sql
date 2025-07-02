-- Drop existing policies first
DROP POLICY IF EXISTS "Users can view their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can create their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can update their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can delete their own article previews" ON public.article_previews;

-- Now we can safely drop the customer_id column and add user_id
ALTER TABLE public.article_previews 
DROP COLUMN customer_id,
ADD COLUMN user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE;

-- Create new policies using user_id directly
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