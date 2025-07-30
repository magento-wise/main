-- Fix the approve_preview_standalone function to set correct status for trigger

CREATE OR REPLACE FUNCTION public.approve_preview_standalone(p_preview_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  preview_record RECORD;
  new_article_id UUID;
  result_data JSONB;
BEGIN
  -- Get the preview record
  SELECT * INTO preview_record
  FROM article_previews 
  WHERE id = p_preview_id;

  -- Check if preview exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview with id % not found', p_preview_id;
  END IF;
  
  -- Check if preview is in pending status
  IF preview_record.status != 'pending' THEN
    RAISE EXCEPTION 'Preview is not in pending status (current: %)', preview_record.status;
  END IF;

  -- Update the preview to approved status
  UPDATE article_previews 
  SET 
    status = 'approved',
    approved_at = NOW()
  WHERE id = p_preview_id;

  -- Create article record with explicit customer_id from preview
  -- IMPORTANT: Set status = 'pending' so the trigger will fire
  INSERT INTO articles (
    customer_id,
    preview_id,
    title,
    video_id,
    workflow_stage,
    status,
    queued_for_generation_at
  ) VALUES (
    preview_record.customer_id,
    p_preview_id,
    preview_record.suggested_title,
    preview_record.video_id,
    'queued_for_generation',
    'pending', -- Changed from 'generating' to 'pending' to trigger the generation
    NOW()
  ) RETURNING id INTO new_article_id;

  -- Update the preview with the article link
  UPDATE article_previews 
  SET 
    generation_article_id = new_article_id,
    moved_to_generation_at = NOW()
  WHERE id = p_preview_id;

  result_data := jsonb_build_object(
    'success', true,
    'preview_id', p_preview_id,
    'article_id', new_article_id,
    'status', 'approved'
  );

  RETURN result_data;

EXCEPTION 
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Approval failed: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
END;
$$;

-- Also fix any existing articles that have wrong status
UPDATE articles 
SET status = 'pending'
WHERE workflow_stage = 'queued_for_generation' 
  AND status = 'generating'
  AND content IS NULL;

-- Verify the fix
SELECT 
  id, 
  title, 
  workflow_stage, 
  status, 
  preview_id,
  CASE 
    WHEN content IS NULL THEN 'No content'
    ELSE 'Has content'
  END as content_status
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
ORDER BY created_at ASC; 