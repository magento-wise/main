-- Update the trigger function to also automatically generate the article content
CREATE OR REPLACE FUNCTION public.move_approved_preview_to_generation()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
  article_id_var UUID;
  customer_id_var UUID;
BEGIN
  -- Only trigger when status changes to 'approved'
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    -- Get customer ID
    SELECT id INTO customer_id_var FROM customers WHERE user_id = NEW.user_id LIMIT 1;
    
    -- Create a full article record
    INSERT INTO articles (
      customer_id,
      title,
      video_id,
      channel_name,
      source_channel_id,
      workflow_stage,
      queued_for_generation_at,
      status
    ) VALUES (
      customer_id_var,
      NEW.suggested_title,
      NEW.video_id,
      NEW.channel_name,
      (SELECT id FROM youtube_channels WHERE channel_id = NEW.video_id LIMIT 1),
      'queued_for_generation',
      now(),
      'queued'
    ) RETURNING id INTO article_id_var;
    
    -- Update the preview with the generation article ID and timestamp
    NEW.generation_article_id := article_id_var;
    NEW.moved_to_generation_at := now();
    
    -- Create notification for article generation
    INSERT INTO notifications (
      user_id,
      customer_id,
      type,
      title,
      message,
      data
    ) VALUES (
      NEW.user_id,
      customer_id_var,
      'article_generation',
      'Article Queued for Generation',
      'Your approved preview "' || NEW.suggested_title || '" has been queued for full article generation.',
      jsonb_build_object(
        'preview_id', NEW.id,
        'article_id', article_id_var,
        'stage', 'queued_for_generation'
      )
    );

    -- Automatically trigger article generation by calling the edge function
    -- Note: This uses pg_net extension to make HTTP calls from the database
    PERFORM net.http_post(
      url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/generate-articles',
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer ' || current_setting('app.service_role_key', true) || '"}'::jsonb,
      body := jsonb_build_object(
        'user_id', NEW.user_id,
        'customer_id', customer_id_var,
        'preview_ids', jsonb_build_array(NEW.id)
      )
    );
  END IF;
  
  RETURN NEW;
END;
$function$;