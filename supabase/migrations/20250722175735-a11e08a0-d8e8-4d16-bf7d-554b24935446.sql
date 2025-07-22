-- Fix the create_preview_notification function with proper search_path
CREATE OR REPLACE FUNCTION public.create_preview_notification()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  customer_user_id UUID;
BEGIN
  -- Get the user_id for this customer_id
  SELECT user_id INTO customer_user_id 
  FROM customers 
  WHERE id = NEW.customer_id;
  
  -- Create notification
  INSERT INTO notifications (
    user_id,
    customer_id,
    type,
    title,
    message,
    data
  ) VALUES (
    customer_user_id,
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