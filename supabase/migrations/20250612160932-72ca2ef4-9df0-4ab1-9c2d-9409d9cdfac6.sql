
-- Add the missing search_intent column to seo_keywords table
ALTER TABLE public.seo_keywords 
ADD COLUMN search_intent text DEFAULT 'informational';

-- Add estimated_difficulty column for better keyword analysis
ALTER TABLE public.seo_keywords 
ADD COLUMN estimated_difficulty text DEFAULT 'medium';

-- Add keyword_type column to distinguish between primary, secondary, long-tail
ALTER TABLE public.seo_keywords 
ADD COLUMN keyword_type text DEFAULT 'secondary';
