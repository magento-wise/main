-- Fix the create_preview_notification trigger function to use user_id instead of customer_id
CREATE OR REPLACE FUNCTION public.create_preview_notification()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
  customer_user_id UUID;
  customer_record_id UUID;
BEGIN
  -- Get the customer_id for this user_id
  SELECT id INTO customer_record_id 
  FROM customers 
  WHERE user_id = NEW.user_id;
  
  -- Create notification
  INSERT INTO notifications (
    user_id,
    customer_id,
    type,
    title,
    message,
    data
  ) VALUES (
    NEW.user_id,
    customer_record_id,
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
$function$;