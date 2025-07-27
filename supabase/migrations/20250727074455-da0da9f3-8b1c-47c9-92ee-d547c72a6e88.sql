-- Fix more database functions with search path vulnerabilities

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

CREATE OR REPLACE FUNCTION public.cleanup_old_rejected_content()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  -- Delete rejected articles older than 30 days
  DELETE FROM public.articles 
  WHERE status = 'rejected' 
    AND rejected_at IS NOT NULL 
    AND rejected_at < NOW() - INTERVAL '30 days';
    
  -- Delete rejected article previews older than 30 days
  DELETE FROM public.article_previews 
  WHERE status = 'rejected' 
    AND rejected_at IS NOT NULL 
    AND rejected_at < NOW() - INTERVAL '30 days';
    
  -- Log the cleanup action
  INSERT INTO public.audit_log (
    action, 
    table_name, 
    user_id, 
    new_values
  ) VALUES (
    'auto_cleanup_rejected_content',
    'articles,article_previews',
    NULL,
    jsonb_build_object(
      'cleanup_date', NOW(),
      'cutoff_date', NOW() - INTERVAL '30 days'
    )
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_owner(user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = user_id
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_user_privileges(p_user_id uuid)
RETURNS TABLE(privilege_name text, granted_at timestamp with time zone, expires_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  -- If user is owner, return all privileges
  IF EXISTS (SELECT 1 FROM public.owner_config WHERE owner_user_id = p_user_id) THEN
    RETURN QUERY
    SELECT 
      'OWNER - ALL PRIVILEGES'::TEXT as privilege_name,
      NOW() as granted_at,
      NULL::TIMESTAMP WITH TIME ZONE as expires_at;
    RETURN;
  END IF;
  
  -- Return user's specific privileges
  RETURN QUERY
  SELECT 
    up.privilege::TEXT as privilege_name,
    up.granted_at,
    up.expires_at
  FROM public.user_privileges up
  WHERE up.user_id = p_user_id 
  AND up.is_active = true
  ORDER BY up.granted_at DESC;
END;
$function$;

CREATE OR REPLACE FUNCTION public.generate_ticket_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RETURN 'SN-' || EXTRACT(YEAR FROM NOW()) || '-' || LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_ticket_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF NEW.ticket_number IS NULL THEN
    NEW.ticket_number := public.generate_ticket_number();
    -- Ensure uniqueness
    WHILE EXISTS (SELECT 1 FROM public.support_tickets WHERE ticket_number = NEW.ticket_number) LOOP
      NEW.ticket_number := public.generate_ticket_number();
    END LOOP;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;