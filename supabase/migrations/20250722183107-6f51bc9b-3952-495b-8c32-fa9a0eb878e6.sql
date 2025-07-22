-- Disable the problematic trigger
ALTER TABLE public.article_previews DISABLE TRIGGER on_article_preview_approved;

-- Modify the direct function to handle everything cleanly
CREATE OR REPLACE FUNCTION approve_preview_directly(p_preview_id uuid) 
RETURNS json
LANGUAGE sql
SECURITY DEFINER
AS $$
WITH preview_data AS (
  SELECT * FROM public.article_previews WHERE id = p_preview_id
),
update_preview AS (
  UPDATE public.article_previews 
  SET status = 'approved', 
      approved_at = NOW() 
  WHERE id = p_preview_id
  RETURNING *
),
inserted_article AS (
  INSERT INTO public.articles (
    customer_id,
    preview_id,
    title,
    video_id,
    workflow_stage,
    status,
    queued_for_generation_at
  ) 
  SELECT 
    customer_id,
    id,
    suggested_title,
    video_id,
    'queued_for_generation',
    'generating',
    NOW()
  FROM preview_data
  RETURNING id
),
link_update AS (
  UPDATE public.article_previews 
  SET 
    generation_article_id = (SELECT id FROM inserted_article),
    moved_to_generation_at = NOW()
  WHERE id = p_preview_id
)
SELECT json_build_object(
  'success', true,
  'preview_id', p_preview_id,
  'article_id', (SELECT id FROM inserted_article),
  'status', 'approved'
)
$$;