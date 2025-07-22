-- SECURITY FIX MIGRATION - Phase 2
-- Complete remaining function security fixes and WordPress credential encryption

-- Fix remaining functions with mutable search paths
CREATE OR REPLACE FUNCTION public.increment_preview_usage(p_user_id uuid, p_customer_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  current_usage INTEGER;
  usage_limit INTEGER;
BEGIN
  -- Get current usage for today
  SELECT previews_used INTO current_usage
  FROM public.daily_banner_previews
  WHERE user_id = p_user_id AND date = CURRENT_DATE;
  
  -- If no record exists, create one
  IF current_usage IS NULL THEN
    INSERT INTO public.daily_banner_previews (user_id, customer_id, date, previews_used)
    VALUES (p_user_id, p_customer_id, CURRENT_DATE, 0);
    current_usage := 0;
  END IF;
  
  -- Get user's limit
  SELECT previews_limit INTO usage_limit
  FROM public.check_daily_preview_limit(p_user_id)
  LIMIT 1;
  
  -- Check if user can still generate
  IF current_usage >= COALESCE(usage_limit, 1) THEN
    RETURN FALSE;
  END IF;
  
  -- Increment usage
  UPDATE public.daily_banner_previews
  SET previews_used = previews_used + 1,
      last_preview_at = NOW(),
      updated_at = NOW()
  WHERE user_id = p_user_id AND date = CURRENT_DATE;
  
  RETURN TRUE;
END;
$function$;

-- Add WordPress credential encryption functions
CREATE OR REPLACE FUNCTION public.encrypt_wordpress_credentials()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  customer_record RECORD;
BEGIN
  -- Update all customers with plaintext WordPress passwords
  FOR customer_record IN 
    SELECT id, wordpress_password 
    FROM public.customers 
    WHERE wordpress_password IS NOT NULL 
    AND wordpress_password != '' 
    AND LENGTH(wordpress_password) < 200 -- Assume encrypted passwords are longer
  LOOP
    -- Encrypt the password
    UPDATE public.customers
    SET wordpress_password = public.encrypt_sensitive_data(customer_record.wordpress_password)
    WHERE id = customer_record.id;
  END LOOP;
  
  -- Log the encryption action
  INSERT INTO public.audit_log (
    action,
    table_name,
    new_values,
    user_id
  ) VALUES (
    'encrypt_wordpress_credentials',
    'customers',
    jsonb_build_object('encrypted_count', (SELECT COUNT(*) FROM public.customers WHERE wordpress_password IS NOT NULL)),
    NULL
  );
END;
$function$;

-- Create function to safely decrypt WordPress credentials for use
CREATE OR REPLACE FUNCTION public.get_wordpress_credentials(p_customer_id uuid, p_user_id uuid)
RETURNS TABLE(wordpress_url text, wordpress_username text, wordpress_password text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  customer_record RECORD;
BEGIN
  -- Verify user owns this customer record
  SELECT * INTO customer_record
  FROM public.customers
  WHERE id = p_customer_id AND user_id = p_user_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Access denied: Customer not found or access not authorized';
  END IF;
  
  -- Return decrypted credentials
  RETURN QUERY
  SELECT 
    customer_record.wordpress_url,
    customer_record.wordpress_username,
    CASE 
      WHEN customer_record.wordpress_password IS NOT NULL 
      THEN public.decrypt_sensitive_data(customer_record.wordpress_password)
      ELSE NULL
    END as wordpress_password;
END;
$function$;

-- Run the encryption for existing data
SELECT public.encrypt_wordpress_credentials();

-- Create secure API key rotation management functions
CREATE OR REPLACE FUNCTION public.rotate_api_key_safely(p_key_id uuid, p_new_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  old_key_record RECORD;
BEGIN
  -- Verify user is owner
  IF NOT EXISTS (SELECT 1 FROM public.owner_config WHERE owner_user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only owners can rotate API keys';
  END IF;
  
  -- Get the old key record
  SELECT * INTO old_key_record
  FROM public.youtube_api_keys
  WHERE id = p_key_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'API key not found';
  END IF;
  
  -- Update the key
  UPDATE public.youtube_api_keys
  SET 
    api_key = p_new_key,
    daily_quota_used = 0,
    error_count = 0,
    updated_at = NOW()
  WHERE id = p_key_id;
  
  -- Log the rotation
  INSERT INTO public.audit_log (
    action,
    table_name,
    record_id,
    old_values,
    new_values,
    user_id
  ) VALUES (
    'api_key_rotated',
    'youtube_api_keys',
    p_key_id::text,
    jsonb_build_object('old_key_hash', md5(old_key_record.api_key)),
    jsonb_build_object('new_key_hash', md5(p_new_key), 'rotation_date', NOW()),
    auth.uid()
  );
  
  RETURN TRUE;
END;
$function$;

-- Create function to validate API key format before storage
CREATE OR REPLACE FUNCTION public.validate_api_key_format(p_api_key text, p_provider text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  -- YouTube API key validation
  IF p_provider = 'youtube' THEN
    -- YouTube keys start with AIzaSy and are 39 characters long
    IF p_api_key ~ '^AIzaSy[A-Za-z0-9_-]{33}$' THEN
      RETURN TRUE;
    END IF;
  END IF;
  
  -- OpenAI API key validation
  IF p_provider = 'openai' THEN
    -- OpenAI keys start with sk- and are longer
    IF p_api_key ~ '^sk-[A-Za-z0-9]{40,}$' THEN
      RETURN TRUE;
    END IF;
  END IF;
  
  RETURN FALSE;
END;
$function$;

-- Create secure API key insertion function
CREATE OR REPLACE FUNCTION public.add_api_key_safely(p_api_key text, p_provider text, p_daily_limit integer DEFAULT 10000)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  new_key_id UUID;
BEGIN
  -- Verify user is owner
  IF NOT EXISTS (SELECT 1 FROM public.owner_config WHERE owner_user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only owners can add API keys';
  END IF;
  
  -- Validate key format
  IF NOT public.validate_api_key_format(p_api_key, p_provider) THEN
    RAISE EXCEPTION 'Invalid API key format for provider: %', p_provider;
  END IF;
  
  -- Insert the key
  IF p_provider = 'youtube' THEN
    INSERT INTO public.youtube_api_keys (
      api_key,
      is_active,
      daily_quota_limit,
      daily_quota_used,
      error_count
    ) VALUES (
      p_api_key,
      true,
      p_daily_limit,
      0,
      0
    ) RETURNING id INTO new_key_id;
  END IF;
  
  -- Log the addition
  INSERT INTO public.audit_log (
    action,
    table_name,
    record_id,
    new_values,
    user_id
  ) VALUES (
    'api_key_added',
    CASE WHEN p_provider = 'youtube' THEN 'youtube_api_keys' END,
    new_key_id::text,
    jsonb_build_object(
      'provider', p_provider,
      'key_hash', md5(p_api_key),
      'daily_limit', p_daily_limit
    ),
    auth.uid()
  );
  
  RETURN new_key_id;
END;
$function$;