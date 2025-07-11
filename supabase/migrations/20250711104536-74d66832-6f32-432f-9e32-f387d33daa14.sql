-- Fix the trigger function that moves approved previews to generation
CREATE OR REPLACE FUNCTION public.move_approved_preview_to_generation()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  -- Only trigger when status changes to 'approved'
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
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
      (SELECT id FROM customers WHERE user_id = NEW.user_id LIMIT 1),  -- Fixed: use 'id' instead of 'customer_id'
      NEW.suggested_title,
      NEW.video_id,
      NEW.channel_name,
      (SELECT id FROM youtube_channels WHERE channel_id = NEW.video_id LIMIT 1),
      'queued_for_generation',
      now(),
      'queued'
    ) RETURNING id INTO NEW.generation_article_id;
    
    -- Update the preview with the generation timestamp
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
      (SELECT id FROM customers WHERE user_id = NEW.user_id LIMIT 1),  -- Fixed: use 'id' instead of 'customer_id'
      'article_generation',
      'Article Queued for Generation',
      'Your approved preview "' || NEW.suggested_title || '" has been queued for full article generation.',
      jsonb_build_object(
        'preview_id', NEW.id,
        'article_id', NEW.generation_article_id,
        'stage', 'queued_for_generation'
      )
    );
  END IF;
  
  RETURN NEW;
END;
$function$;