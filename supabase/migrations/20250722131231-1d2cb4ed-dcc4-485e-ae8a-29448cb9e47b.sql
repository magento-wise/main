-- Check and create approve_preview_safely function if needed
CREATE OR REPLACE FUNCTION public.approve_preview_safely(preview_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  preview_record RECORD;
  user_id_var UUID;
  customer_id_var UUID;
  result_data JSONB;
BEGIN
  -- Get the preview record with user validation
  SELECT ap.*, c.user_id as customer_user_id, c.id as customer_id 
  INTO preview_record
  FROM public.article_previews ap
  LEFT JOIN public.customers c ON ap.customer_id = c.id
  WHERE ap.id = preview_id
  AND ap.status = 'pending';

  -- Check if preview was found
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found or already processed';
  END IF;

  -- Validate user access
  IF preview_record.customer_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Access denied';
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