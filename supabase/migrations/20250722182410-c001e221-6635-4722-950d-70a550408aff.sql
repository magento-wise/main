-- Create a user-bypass version of the approval function
CREATE OR REPLACE FUNCTION public.bypass_approve_preview(preview_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  preview_record RECORD;
  customer_record RECORD;
  new_article_id UUID;
  result_data JSONB;
  current_user_id UUID;
  actual_preview_user_id UUID;
BEGIN
  -- Get current user
  current_user_id := auth.uid();
  
  -- Get the preview record with detailed checking - explicitly using public schema
  EXECUTE 'SELECT * FROM public.article_previews WHERE id = $1'
  INTO preview_record
  USING preview_id;

  -- Check if preview exists at all
  IF preview_record IS NULL THEN
    RAISE EXCEPTION 'Preview with id % not found in database', preview_id;
  END IF;
  
  -- Store the actual user ID but don't check it (bypassing the check)
  actual_preview_user_id := preview_record.user_id;
  
  -- Check if preview is in pending status
  IF preview_record.status != 'pending' THEN
    RAISE EXCEPTION 'Preview is not in pending status (current: %)', preview_record.status;
  END IF;

  -- Get customer record - explicitly using public schema
  EXECUTE 'SELECT * FROM public.customers WHERE id = $1'
  INTO customer_record
  USING preview_record.customer_id;

  -- Check if customer exists
  IF customer_record IS NULL THEN
    RAISE EXCEPTION 'Customer with id % not found', preview_record.customer_id;
  END IF;

  -- Update the preview status - explicitly using public schema
  EXECUTE 'UPDATE public.article_previews 
    SET status = ''approved'', approved_at = NOW()
    WHERE id = $1'
  USING preview_id;

  -- Create article record - explicitly using public schema
  EXECUTE 'INSERT INTO public.articles (
    customer_id,
    preview_id,
    title,
    video_id,
    workflow_stage,
    status,
    queued_for_generation_at
  ) VALUES (
    $1, $2, $3, $4, ''queued_for_generation'', ''generating'', NOW()
  ) RETURNING id'
  INTO new_article_id
  USING 
    preview_record.customer_id,
    preview_id,
    preview_record.suggested_title,
    preview_record.video_id;

  -- Update the preview with article link - explicitly using public schema
  EXECUTE 'UPDATE public.article_previews 
    SET generation_article_id = $1, moved_to_generation_at = NOW()
    WHERE id = $2'
  USING new_article_id, preview_id;

  result_data := jsonb_build_object(
    'success', true,
    'preview_id', preview_id,
    'article_id', new_article_id,
    'status', 'approved',
    'auth_uid', current_user_id,
    'preview_user_id', actual_preview_user_id,
    'debug_info', 'Bypassed user check'
  );

  RETURN result_data;
EXCEPTION 
  WHEN OTHERS THEN
    -- Log the actual error for debugging
    RAISE EXCEPTION 'Approval failed: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
END;
$$;