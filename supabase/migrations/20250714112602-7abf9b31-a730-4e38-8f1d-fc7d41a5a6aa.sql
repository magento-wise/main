-- Fix the trigger_banner_generation function to actually call the auto-banner-generation edge function
CREATE OR REPLACE FUNCTION public.trigger_banner_generation()
RETURNS TRIGGER AS $$
DECLARE
  user_id_var UUID;
  function_url TEXT;
  request_payload JSONB;
BEGIN
  -- Only trigger when article moves to awaiting_banner_approval
  IF NEW.workflow_stage = 'awaiting_banner_approval' AND OLD.workflow_stage != 'awaiting_banner_approval' THEN
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
    -- Set workflow stage to generating_banner
    NEW.workflow_stage := 'generating_banner';
    
    -- Prepare the payload for the edge function
    request_payload := jsonb_build_object(
      'articleId', NEW.id::text,
      'userId', user_id_var::text,
      'customerId', NEW.customer_id::text
    );
    
    -- Build the function URL
    function_url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-banner-generation';
    
    -- Call the auto-banner-generation edge function asynchronously
    -- Using pg_net extension to make HTTP request
    PERFORM net.http_post(
      url := function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
      ),
      body := request_payload
    );
    
    RAISE NOTICE 'Called auto-banner-generation function for article: % with payload: %', NEW.id, request_payload;
    
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;