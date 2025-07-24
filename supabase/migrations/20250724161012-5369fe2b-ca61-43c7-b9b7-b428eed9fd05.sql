-- SECURITY FIXES - Phase 1: Critical Issues

-- First, encrypt any remaining WordPress passwords
SELECT encrypt_existing_wordpress_passwords();

-- Fix Security Definer Functions with mutable search paths
-- These are the most critical security vulnerabilities

-- 1. Fix increment_api_request_count function
CREATE OR REPLACE FUNCTION public.increment_api_request_count(key_id uuid, increment_amount integer DEFAULT 1)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    UPDATE public.platform_api_keys 
    SET 
        request_count = COALESCE(request_count, 0) + increment_amount,
        last_used_at = NOW()
    WHERE id = key_id;
END;
$function$;

-- 2. Fix increment_error_count function
CREATE OR REPLACE FUNCTION public.increment_error_count(key_id uuid, error_msg text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    UPDATE public.youtube_api_keys 
    SET 
        error_count = COALESCE(error_count, 0) + 1,
        last_error = error_msg
    WHERE id = key_id;
END;
$function$;

-- 3. Fix increment_quota_used function
CREATE OR REPLACE FUNCTION public.increment_quota_used(key_id uuid, quota_amount integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    UPDATE public.youtube_api_keys 
    SET 
        daily_quota_used = COALESCE(daily_quota_used, 0) + quota_amount,
        last_used_at = NOW()
    WHERE id = key_id;
END;
$function$;

-- 4. Fix calculate_next_publish_date function
CREATE OR REPLACE FUNCTION public.calculate_next_publish_date(customer_id uuid, reference_date timestamp with time zone DEFAULT now())
RETURNS timestamp with time zone
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  customer_settings RECORD;
  next_date TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Get customer publishing settings
  SELECT publishing_interval_days, publishing_time, next_publish_date
  INTO customer_settings
  FROM public.customers
  WHERE id = customer_id;
  
  -- If no next publish date is set, use reference date + interval
  IF customer_settings.next_publish_date IS NULL THEN
    next_date := (reference_date::DATE + customer_settings.publishing_interval_days * INTERVAL '1 day')::DATE + customer_settings.publishing_time;
  ELSE
    -- Use the existing next publish date
    next_date := customer_settings.next_publish_date;
  END IF;
  
  RETURN next_date;
END;
$function$;

-- 5. Fix update_next_publish_date trigger function
CREATE OR REPLACE FUNCTION public.update_next_publish_date()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  customer_settings RECORD;
BEGIN
  -- Only update if article was just published
  IF NEW.published_at IS NOT NULL AND OLD.published_at IS NULL THEN
    -- Get customer settings
    SELECT publishing_interval_days, publishing_time, publishing_mode
    INTO customer_settings
    FROM public.customers
    WHERE id = NEW.customer_id;
    
    -- If auto publishing is enabled, update next publish date
    IF customer_settings.publishing_mode = 'auto' THEN
      UPDATE public.customers
      SET next_publish_date = (NEW.published_at::DATE + customer_settings.publishing_interval_days * INTERVAL '1 day')::DATE + customer_settings.publishing_time
      WHERE id = NEW.customer_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- 6. Fix process_payment function
CREATE OR REPLACE FUNCTION public.process_payment(user_id uuid, amount numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    INSERT INTO public.transactions (user_id, amount, status)
    VALUES (user_id, amount, 'pending');
    -- Add logic to process payment with your payment processor here
END;
$function$;

-- 7. Fix get_active_cron_jobs function
CREATE OR REPLACE FUNCTION public.get_active_cron_jobs()
RETURNS TABLE(jobid bigint, schedule text, command text, jobname text, active boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    cron.jobid,
    cron.schedule,
    cron.command,
    cron.jobname,
    cron.active
  FROM cron.job;
END;
$function$;

-- Log the security fixes
INSERT INTO public.audit_log (
  action,
  table_name,
  user_id,
  new_values
) VALUES (
  'security_fixes_phase_1',
  'system_security',
  auth.uid(),
  jsonb_build_object(
    'fixes_applied', jsonb_build_array(
      'encrypted_wordpress_passwords',
      'hardened_security_definer_functions',
      'added_search_path_restrictions'
    ),
    'timestamp', NOW(),
    'phase', 'critical_fixes'
  )
);