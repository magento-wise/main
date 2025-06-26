
-- Create article_previews table to store strategic summaries before full article generation
CREATE TABLE public.article_previews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID NOT NULL,
  video_id TEXT NOT NULL,
  channel_name TEXT,
  video_title TEXT,
  video_url TEXT,
  suggested_title TEXT NOT NULL,
  summary TEXT NOT NULL,
  strategic_value TEXT NOT NULL,
  strategic_fit TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  client_feedback TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  approved_at TIMESTAMP WITH TIME ZONE,
  article_id UUID -- Reference to final article if approved and generated
);

-- Add Row Level Security
ALTER TABLE public.article_previews ENABLE ROW LEVEL SECURITY;

-- Create policies for article_previews
CREATE POLICY "Users can view their own article previews" 
  ON public.article_previews 
  FOR SELECT 
  USING (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can create their own article previews" 
  ON public.article_previews 
  FOR INSERT 
  WITH CHECK (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update their own article previews" 
  ON public.article_previews 
  FOR UPDATE 
  USING (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can delete their own article previews" 
  ON public.article_previews 
  FOR DELETE 
  USING (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_article_previews_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language plpgsql;

CREATE TRIGGER update_article_previews_updated_at
    BEFORE UPDATE ON article_previews
    FOR EACH ROW
    EXECUTE FUNCTION update_article_previews_updated_at();
