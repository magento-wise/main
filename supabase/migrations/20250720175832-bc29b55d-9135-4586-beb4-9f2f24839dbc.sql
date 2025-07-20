-- Standardize Status Enums - Create unified content_status type (Fixed)

-- Step 1: Create the standardized content_status enum
CREATE TYPE public.content_status AS ENUM (
  'draft', 'pending', 'approved', 'rejected', 
  'generating', 'completed', 'published', 'failed'
);

-- Step 2: Handle article_previews.status dependencies first
-- Drop the dependent trigger temporarily
DROP TRIGGER IF EXISTS on_article_preview_approved ON public.article_previews;

-- Update article_previews.status to use content_status
-- First add new column with enum type
ALTER TABLE public.article_previews 
ADD COLUMN new_status public.content_status;

-- Map existing values to new enum
UPDATE public.article_previews 
SET new_status = CASE 
  WHEN status = 'processing' THEN 'generating'::public.content_status
  WHEN status = 'pending' THEN 'pending'::public.content_status
  WHEN status = 'approved' THEN 'approved'::public.content_status
  WHEN status = 'rejected' THEN 'rejected'::public.content_status
  WHEN status = 'published' THEN 'published'::public.content_status
  ELSE 'pending'::public.content_status
END;

-- Drop old column and rename new one
ALTER TABLE public.article_previews DROP COLUMN status;
ALTER TABLE public.article_previews RENAME COLUMN new_status TO status;
ALTER TABLE public.article_previews ALTER COLUMN status SET NOT NULL;
ALTER TABLE public.article_previews ALTER COLUMN status SET DEFAULT 'pending'::public.content_status;

-- Recreate the trigger with updated logic for new enum values
CREATE TRIGGER on_article_preview_approved
  AFTER UPDATE ON public.article_previews
  FOR EACH ROW
  WHEN (NEW.status = 'approved'::public.content_status AND OLD.status != 'approved'::public.content_status)
  EXECUTE FUNCTION public.move_approved_preview_to_generation();

-- Step 3: Update articles.status to use content_status
-- First add new column with enum type
ALTER TABLE public.articles 
ADD COLUMN new_status public.content_status;

-- Map existing values to new enum
UPDATE public.articles 
SET new_status = CASE 
  WHEN status = 'pending' THEN 'pending'::public.content_status
  WHEN status = 'draft' THEN 'draft'::public.content_status
  WHEN status = 'queued' THEN 'pending'::public.content_status
  WHEN status = 'generating' THEN 'generating'::public.content_status
  WHEN status = 'completed' THEN 'completed'::public.content_status
  WHEN status = 'published' THEN 'published'::public.content_status
  WHEN status = 'failed' THEN 'failed'::public.content_status
  ELSE 'draft'::public.content_status
END;

-- Drop old column and rename new one
ALTER TABLE public.articles DROP COLUMN status;
ALTER TABLE public.articles RENAME COLUMN new_status TO status;
ALTER TABLE public.articles ALTER COLUMN status SET DEFAULT 'draft'::public.content_status;

-- Step 4: Update article_banners.generation_status to use content_status
-- First add new column with enum type
ALTER TABLE public.article_banners 
ADD COLUMN new_generation_status public.content_status;

-- Map existing values to new enum
UPDATE public.article_banners 
SET new_generation_status = CASE 
  WHEN generation_status = 'pending' THEN 'pending'::public.content_status
  WHEN generation_status = 'generating' THEN 'generating'::public.content_status
  WHEN generation_status = 'completed' THEN 'completed'::public.content_status
  WHEN generation_status = 'failed' THEN 'failed'::public.content_status
  ELSE 'pending'::public.content_status
END;

-- Drop old column and rename new one
ALTER TABLE public.article_banners DROP COLUMN generation_status;
ALTER TABLE public.article_banners RENAME COLUMN new_generation_status TO generation_status;
ALTER TABLE public.article_banners ALTER COLUMN generation_status SET DEFAULT 'pending'::public.content_status;

-- Step 5: Add comments for documentation
COMMENT ON TYPE public.content_status IS 'Standardized status enum used across all content tables';
COMMENT ON COLUMN public.article_previews.status IS 'Uses standardized content_status enum';
COMMENT ON COLUMN public.articles.status IS 'Uses standardized content_status enum';
COMMENT ON COLUMN public.article_banners.generation_status IS 'Uses standardized content_status enum';