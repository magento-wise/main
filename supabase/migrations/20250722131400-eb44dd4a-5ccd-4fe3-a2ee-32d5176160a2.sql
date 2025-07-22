-- Drop and recreate the approve_preview_safely function to fix customers table reference
DROP FUNCTION IF EXISTS public.approve_preview_safely(uuid);

CREATE OR REPLACE FUNCTION public.approve_preview_safely(preview_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  preview_record RECORD;
  customer_record RECORD;
  result_data JSONB;
BEGIN
  -- Get the preview record
  SELECT * INTO preview_record
  FROM public.article_previews 
  WHERE id = preview_id
  AND status = 'pending'
  AND user_id = auth.uid();

  -- Check if preview was found and belongs to current user
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found or already processed';
  END IF;

  -- Get customer record to validate access
  SELECT * INTO customer_record
  FROM public.customers 
  WHERE id = preview_record.customer_id
  AND user_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Access denied: invalid customer';
  END IF;

  -- Update the preview to approved status
  UPDATE public.article_previews 
  SET 
    status = 'approved',
    approved_at = NOW(),
    updated_at = NOW()
  WHERE id = preview_id;

  -- Create article record in generation queue
  INSERT INTO public.articles (
    customer_id,
    preview_id,
    title,
    video_id,
    workflow_stage,
    status,
    queued_for_generation_at
  ) VALUES (
    preview_record.customer_id,
    preview_id,
    preview_record.suggested_title,
    preview_record.video_id,
    'queued_for_generation',
    'generating',
    NOW()
  );

  result_data := jsonb_build_object(
    'success', true,
    'preview_id', preview_id,
    'status', 'approved'
  );

  RETURN result_data;
END;
$$;