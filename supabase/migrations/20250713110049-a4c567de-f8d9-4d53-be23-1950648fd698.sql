-- Fix foreign key constraint to allow deleting articles
-- First drop the existing constraint
ALTER TABLE public.article_previews 
DROP CONSTRAINT IF EXISTS article_previews_generation_article_id_fkey;

-- Add the constraint back with ON DELETE SET NULL
-- This means when an article is deleted, the generation_article_id in previews will be set to NULL
ALTER TABLE public.article_previews 
ADD CONSTRAINT article_previews_generation_article_id_fkey 
FOREIGN KEY (generation_article_id) 
REFERENCES public.articles(id) 
ON DELETE SET NULL;