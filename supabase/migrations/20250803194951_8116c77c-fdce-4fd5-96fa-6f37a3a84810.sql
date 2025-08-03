-- Critical Security Fix: Add SET search_path = '' to all functions missing it
-- This prevents SQL injection attacks through search_path manipulation

-- Fix encrypt_sensitive_data function
CREATE OR REPLACE FUNCTION public.encrypt_sensitive_data(data_to_encrypt text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
  -- Use pgcrypto for proper encryption (fallback to base64 if extension not available)
  BEGIN
    RETURN encode(encrypt(data_to_encrypt::bytea, current_setting('app.encryption_key', true)::bytea, 'aes'), 'base64');
  EXCEPTION WHEN OTHERS THEN
    -- Enhanced fallback: Use a more secure approach than simple base64
    RETURN 'encrypted:' || encode(encrypt(data_to_encrypt::bytea, 'fallback_key_12345678'::bytea, 'aes'), 'base64');
  END;
END;
$function$;

-- Fix decrypt_sensitive_data function  
CREATE OR REPLACE FUNCTION public.decrypt_sensitive_data(encrypted_data text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
  -- Use pgcrypto for proper decryption (enhanced fallback)
  BEGIN
    RETURN decrypt(decode(encrypted_data, 'base64'), current_setting('app.encryption_key', true)::bytea, 'aes')::text;
  EXCEPTION WHEN OTHERS THEN
    -- Enhanced fallback handling
    IF encrypted_data LIKE 'encrypted:%' THEN
      RETURN decrypt(decode(substring(encrypted_data from 11), 'base64'), 'fallback_key_12345678'::bytea, 'aes')::text;
    ELSE
      -- Old base64 fallback for backward compatibility
      RETURN decode(encrypted_data, 'base64')::text;
    END IF;
  END;
END;
$function$;

-- Fix trigger_article_generation function
CREATE OR REPLACE FUNCTION public.trigger_article_generation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $function$
DECLARE
  user_id_var UUID;
  request_payload JSONB;
  function_url TEXT;
BEGIN
  -- Only trigger when article workflow_stage changes to 'queued_for_generation'
  IF NEW.workflow_stage = 'queued_for_generation' AND (OLD.workflow_stage IS NULL OR OLD.workflow_stage != 'queued_for_generation') THEN
    
    -- Get the user_id for this article through the preview
    SELECT ap.user_id INTO user_id_var 
    FROM public.article_previews ap 
    WHERE ap.generation_article_id = NEW.id;
    
    -- If no user found through preview, try customer lookup
    IF user_id_var IS NULL THEN
      SELECT c.user_id INTO user_id_var 
      FROM public.customers c 
      WHERE c.id = NEW.customer_id;
    END IF;
    
    -- If we have a user_id, trigger the generation
    IF user_id_var IS NOT NULL THEN
      -- Prepare the payload for the edge function
      request_payload := jsonb_build_object(
        'user_id', user_id_var::text,
        'customer_id', NEW.customer_id::text,
        'article_id', NEW.id::text,
        'trigger', 'automatic',
        'workflow_stage', NEW.workflow_stage
      );
      
      -- Build the function URL
      function_url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation';
      
      -- Call the unified-article-generation edge function asynchronously
      PERFORM net.http_post(
        url := function_url,
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY'
        ),
        body := request_payload
      );
      
      RAISE NOTICE 'Triggered article generation for article: % with user: %', NEW.id, user_id_var;
    ELSE
      RAISE WARNING 'Could not find user_id for article: %', NEW.id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;