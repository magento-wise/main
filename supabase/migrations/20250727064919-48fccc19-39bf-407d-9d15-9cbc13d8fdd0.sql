-- Phase 1: Critical Security Fixes

-- Fix database functions with search path vulnerabilities
-- Update all security-sensitive functions to use SET search_path = ''

CREATE OR REPLACE FUNCTION public.validate_owner_access()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    current_user_id uuid;
BEGIN
    -- Get current authenticated user
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RETURN false;
    END IF;
    
    -- Check if user exists in owner_config table
    RETURN EXISTS (
        SELECT 1 
        FROM public.owner_config 
        WHERE owner_user_id = current_user_id
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.user_has_privilege(p_user_id uuid, p_privilege user_privilege)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  -- Check if user is owner (highest privilege)
  IF EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = p_user_id
  ) THEN
    RETURN true;
  END IF;
  
  -- Check if user has admin_full_access
  IF EXISTS (
    SELECT 1 FROM public.user_privileges 
    WHERE user_id = p_user_id 
    AND privilege = 'admin_full_access'
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > NOW())
  ) THEN
    RETURN true;
  END IF;
  
  -- Check for specific privilege
  RETURN EXISTS (
    SELECT 1 FROM public.user_privileges 
    WHERE user_id = p_user_id 
    AND privilege = p_privilege
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > NOW())
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.check_rate_limit(p_user_id uuid, p_ip_address inet, p_operation text, p_limit integer, p_window_minutes integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    current_count integer;
    window_start timestamp with time zone;
BEGIN
    -- Calculate the window start time
    window_start := now() - (p_window_minutes || ' minutes')::interval;
    
    -- Count operations in the current window
    SELECT COUNT(*)
    INTO current_count
    FROM public.rate_limit_log
    WHERE (user_id = p_user_id OR ip_address = p_ip_address)
      AND operation = p_operation
      AND created_at >= window_start;
    
    -- Check if limit is exceeded
    IF current_count >= p_limit THEN
        RETURN false;
    END IF;
    
    -- Log this operation attempt
    INSERT INTO public.rate_limit_log (user_id, ip_address, operation, created_at)
    VALUES (p_user_id, p_ip_address, p_operation, now());
    
    RETURN true;
EXCEPTION
    WHEN OTHERS THEN
        -- Log error and fail safely
        INSERT INTO public.audit_log (action, table_name, user_id, new_values)
        VALUES ('rate_limit_error', 'security', p_user_id, 
                jsonb_build_object('error', SQLERRM, 'operation', p_operation));
        RETURN true; -- Fail open for availability
END;
$function$;

CREATE OR REPLACE FUNCTION public.log_audit_action(p_action text, p_table_name text DEFAULT NULL::text, p_record_id text DEFAULT NULL::text, p_old_values jsonb DEFAULT NULL::jsonb, p_new_values jsonb DEFAULT NULL::jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    INSERT INTO public.audit_log (
        action,
        table_name,
        record_id,
        old_values,
        new_values,
        user_id
    )
    VALUES (
        p_action,
        p_table_name,
        p_record_id,
        p_old_values,
        p_new_values,
        auth.uid()
    );
EXCEPTION
    WHEN OTHERS THEN
        -- If there's any error, log it but don't fail the main operation
        RAISE WARNING 'Audit logging failed: %', SQLERRM;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_user_effective_limits(p_user_id uuid)
RETURNS TABLE(max_channels integer, max_articles_per_month integer, scan_frequency_minutes integer, plan_name text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    user_customer_record RECORD;
    user_override_record RECORD;
    plan_record RECORD;
BEGIN
    -- Get customer record
    SELECT * INTO user_customer_record 
    FROM public.customers 
    WHERE user_id = p_user_id 
    LIMIT 1;
    
    -- Initialize plan_record with free plan defaults
    SELECT * INTO plan_record 
    FROM public.billing_plans 
    WHERE name = 'Free' AND active = true 
    LIMIT 1;
    
    -- If no customer record, return default free plan limits
    IF user_customer_record.id IS NULL THEN
        RETURN QUERY SELECT 
            plan_record.max_channels,
            plan_record.max_articles_per_month,
            plan_record.scan_frequency_minutes,
            plan_record.name;
        RETURN;
    END IF;
    
    -- Get plan record if customer has a plan_id
    IF user_customer_record.plan_id IS NOT NULL THEN
        SELECT * INTO plan_record 
        FROM public.billing_plans 
        WHERE id = user_customer_record.plan_id AND active = true;
        
        -- If plan not found, fall back to free plan
        IF plan_record.id IS NULL THEN
            SELECT * INTO plan_record 
            FROM public.billing_plans 
            WHERE name = 'Free' AND active = true 
            LIMIT 1;
        END IF;
    END IF;
    
    -- Check for user overrides
    SELECT * INTO user_override_record 
    FROM public.user_plan_overrides 
    WHERE user_id = p_user_id AND plan_id = plan_record.id 
    LIMIT 1;
    
    -- Return effective limits (override if exists, otherwise plan defaults)
    RETURN QUERY SELECT 
        COALESCE(user_override_record.max_channels_override, plan_record.max_channels),
        COALESCE(user_override_record.articles_per_month_override, plan_record.max_articles_per_month),
        COALESCE(user_override_record.scan_frequency_override, plan_record.scan_frequency_minutes),
        plan_record.name;
END;
$function$;