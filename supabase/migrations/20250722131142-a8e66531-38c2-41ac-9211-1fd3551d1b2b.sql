-- Create the approve_preview_safely function to handle preview approval safely
CREATE OR REPLACE FUNCTION public.approve_preview_safely(preview_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  result JSON;
  article_id_var UUID;
  customer_id_var UUID;
  preview_record RECORD;
  existing_article_id UUID;
BEGIN
  -- Get the preview record
  SELECT * INTO preview_record FROM public.article_previews WHERE id = preview_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found: %', preview_id;
  END IF;
  
  -- Get customer ID
  SELECT id INTO customer_id_var FROM public.customers WHERE user_id = preview_record.user_id;
  
  IF customer_id_var IS NULL THEN
    RAISE EXCEPTION 'Customer not found for user: %', preview_record.user_id;
  END IF;
  
  -- Check if article already exists for this video
  SELECT id INTO existing_article_id 
  FROM public.articles 
  WHERE video_id = preview_record.video_id 
    AND customer_id = customer_id_var 
  LIMIT 1;
  
  IF existing_article_id IS NOT NULL THEN
    -- Use existing article and link it properly
    article_id_var := existing_article_id;
    
    -- Update existing article with preview link and queue it for generation
    UPDATE public.articles 
    SET workflow_stage = 'queued_for_generation',
        queued_for_generation_at = NOW(),
        status = 'queued',
        preview_id = preview_id,
        title = preview_record.suggested_title,
        video_id = preview_record.video_id
    WHERE id = article_id_var;
  ELSE
    -- Create new article with preview_id properly linked
    INSERT INTO public.articles (
      customer_id,
      title,
      video_id,
      workflow_stage,
      queued_for_generation_at,
      status,
      preview_id
    ) VALUES (
      customer_id_var,
      preview_record.suggested_title,
      preview_record.video_id,
      'queued_for_generation',
      NOW(),
      'queued',
      preview_id
    ) RETURNING id INTO article_id_var;
  END IF;
  
  -- Update preview in single atomic operation
  UPDATE public.article_previews 
  SET 
    status = 'approved',
    approved_at = NOW(),
    moved_to_generation_at = NOW(),
    generation_article_id = article_id_var
  WHERE id = preview_id;
  
  -- Return success result
  SELECT json_build_object(
    'id', preview_id,
    'status', 'approved',
    'article_id', article_id_var,
    'preview_title', preview_record.suggested_title
  ) INTO result;
  
  RETURN result;
END;
$$;