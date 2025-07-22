-- Create a debug version of the approval function
CREATE OR REPLACE FUNCTION public.debug_approve_preview(preview_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  preview_record RECORD;
  preview_count INTEGER;
  actual_user_id UUID;
  result_data JSONB;
BEGIN
  -- Get the current user ID
  actual_user_id := auth.uid();
  
  -- Count previews with this ID
  EXECUTE 'SELECT COUNT(*) FROM public.article_previews WHERE id = $1'
  INTO preview_count
  USING preview_id;
  
  -- Try to get the preview directly
  EXECUTE 'SELECT * FROM public.article_previews WHERE id = $1'
  INTO preview_record
  USING preview_id;
  
  -- Return debug information
  result_data := jsonb_build_object(
    'auth_uid', actual_user_id,
    'preview_id', preview_id,
    'preview_exists', preview_count > 0,
    'preview_user_id', preview_record.user_id,
    'preview_status', preview_record.status,
    'id_match', preview_record.user_id = actual_user_id
  );
  
  RETURN result_data;
END;
$$;