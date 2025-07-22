-- Update the article_preview_notification_trigger to not rely on customers table
DROP TRIGGER IF EXISTS article_preview_notification_trigger ON public.article_previews;

-- Create a replacement trigger that uses the user_id directly from the article_previews record
CREATE OR REPLACE FUNCTION public.create_preview_notification_v2()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Create notification directly using the user_id from the preview
  INSERT INTO public.notifications (
    user_id,
    customer_id,
    type,
    title,
    message,
    data
  ) VALUES (
    NEW.user_id,
    NEW.customer_id,
    'article_preview',
    'New Article Preview Ready',
    'A new article preview is ready for your review: ' || NEW.suggested_title,
    jsonb_build_object(
      'preview_id', NEW.id,
      'video_title', NEW.video_title,
      'channel_name', NEW.channel_name
    )
  );
  
  RETURN NEW;
END;
$$;

-- Add the updated trigger
CREATE TRIGGER article_preview_notification_trigger_v2
  AFTER INSERT ON public.article_previews
  FOR EACH ROW
  EXECUTE FUNCTION public.create_preview_notification_v2();