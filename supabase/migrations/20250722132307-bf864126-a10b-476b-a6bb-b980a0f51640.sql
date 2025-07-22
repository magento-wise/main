-- COMPREHENSIVE SECURITY FIX MIGRATION
-- Phase 1: Critical Security Issues

-- 1. REMOVE HARDCODED API KEYS (CRITICAL)
-- Delete any hardcoded API keys from the database
DELETE FROM public.youtube_api_keys 
WHERE api_key = 'AIzaSyAOz5FbeRkqoiHYGyF5FOPy41yXLDoKTyc';

-- 2. FIX REMAINING SECURITY DEFINER VIEWS (CRITICAL)
-- Drop any remaining security definer views
DROP VIEW IF EXISTS public.rotation_api_keys CASCADE;

-- Recreate the view without SECURITY DEFINER
CREATE VIEW public.rotation_api_keys AS 
SELECT 
    id,
    concat(left(api_key, 8), '...') AS api_key_masked,
    'youtube'::text AS provider,
    CASE
        WHEN is_active THEN 'active'::text
        ELSE 'inactive'::text
    END AS status,
    daily_quota_used,
    daily_quota_limit,
    error_count,
    last_used_at,
    created_at,
    updated_at
FROM youtube_api_keys;

-- 3. FIX FUNCTION SEARCH PATH VULNERABILITIES (HIGH PRIORITY)
-- Secure all vulnerable functions by setting search_path = ''

-- Fix get_user_privileges function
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

-- Fix update_profile_token_balance function
CREATE OR REPLACE FUNCTION public.update_profile_token_balance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  -- Update the user's token balance in profiles table
  UPDATE public.profiles
  SET 
    token_balance = NEW.balance_after,
    total_tokens_purchased = CASE 
      WHEN NEW.transaction_type IN ('purchase', 'bonus', 'admin_add') 
      THEN COALESCE(total_tokens_purchased, 0) + GREATEST(NEW.amount, 0)
      ELSE COALESCE(total_tokens_purchased, 0)
    END,
    total_tokens_used = CASE 
      WHEN NEW.transaction_type = 'usage'
      THEN COALESCE(total_tokens_used, 0) + ABS(NEW.amount)
      ELSE COALESCE(total_tokens_used, 0)
    END,
    updated_at = NOW()
  WHERE id = NEW.user_id;
  
  RETURN NEW;
END;
$function$;

-- Fix get_user_effective_limits function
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
    
    -- If no customer record, return default free plan limits
    IF user_customer_record.id IS NULL THEN
        SELECT * INTO plan_record 
        FROM public.billing_plans 
        WHERE name = 'Free' AND active = true 
        LIMIT 1;
        
        RETURN QUERY SELECT 
            plan_record.max_channels,
            plan_record.max_articles_per_month,
            plan_record.scan_frequency_minutes,
            plan_record.name;
        RETURN;
    END IF;
    
    -- Get plan record
    IF user_customer_record.plan_id IS NOT NULL THEN
        SELECT * INTO plan_record 
        FROM public.billing_plans 
        WHERE id = user_customer_record.plan_id AND active = true;
    END IF;
    
    -- If no plan assigned or plan not found, use free plan
    IF plan_record.id IS NULL THEN
        SELECT * INTO plan_record 
        FROM public.billing_plans 
        WHERE name = 'Free' AND active = true 
        LIMIT 1;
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

-- Fix calculate_business_priority_score function
CREATE OR REPLACE FUNCTION public.calculate_business_priority_score(p_customer_plan text, p_customer_ltv numeric, p_urgency_level text, p_created_at timestamp without time zone, p_customer_id uuid DEFAULT NULL::uuid)
RETURNS integer
LANGUAGE plpgsql
SET search_path = ''
AS $function$
DECLARE
  base_score INTEGER := 50;
  plan_bonus INTEGER := 0;
  ltv_bonus INTEGER := 0;
  urgency_bonus INTEGER := 0;
  time_bonus INTEGER := 0;
  retention_bonus INTEGER := 0;
  hours_waiting INTEGER;
BEGIN
  -- Plan tier scoring
  CASE p_customer_plan
    WHEN 'enterprise' THEN plan_bonus := 100;
    WHEN 'pro' THEN plan_bonus := 75;
    WHEN 'starter' THEN plan_bonus := 50;
    ELSE plan_bonus := 25;
  END CASE;

  -- LTV scoring
  IF p_customer_ltv > 500 THEN
    ltv_bonus := 20;
  ELSIF p_customer_ltv > 200 THEN
    ltv_bonus := 10;
  ELSE
    ltv_bonus := 0;
  END IF;

  -- Urgency level scoring
  CASE p_urgency_level
    WHEN 'urgent' THEN urgency_bonus := 30;
    WHEN 'high' THEN urgency_bonus := 15;
    WHEN 'normal' THEN urgency_bonus := 0;
    WHEN 'low' THEN urgency_bonus := -10;
    ELSE urgency_bonus := 0;
  END CASE;

  -- Time in queue bonus (1 point per hour)
  hours_waiting := EXTRACT(EPOCH FROM (NOW() - p_created_at)) / 3600;
  time_bonus := LEAST(hours_waiting::INTEGER, 48); -- Cap at 48 hours

  -- Customer retention risk (simplified logic)
  IF p_customer_id IS NOT NULL THEN
    -- Check if customer has had recent issues or complaints
    SELECT CASE 
      WHEN COUNT(*) > 2 THEN 25 -- High risk customer
      WHEN COUNT(*) > 0 THEN 10 -- Some risk
      ELSE 0 
    END INTO retention_bonus
    FROM public.support_tickets 
    WHERE customer_id = p_customer_id 
    AND created_at > NOW() - INTERVAL '30 days'
    AND priority IN ('high', 'urgent');
  END IF;

  RETURN plan_bonus + ltv_bonus + urgency_bonus + time_bonus + retention_bonus;
END;
$function$;

-- Fix check_user_generation_limits function
CREATE OR REPLACE FUNCTION public.check_user_generation_limits(p_user_id uuid, OUT can_generate boolean, OUT reason text, OUT limits_info jsonb)
RETURNS record
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_global_enabled BOOLEAN;
  v_emergency_mode BOOLEAN;
  v_user_limits RECORD;
  v_daily_count INTEGER;
  v_hourly_count INTEGER;
  v_monthly_count INTEGER;
  v_current_date DATE := CURRENT_DATE;
  v_current_hour INTEGER := EXTRACT(HOUR FROM now());
BEGIN
  -- Check global controls
  SELECT (setting_value::TEXT)::BOOLEAN INTO v_global_enabled
  FROM public.system_controls 
  WHERE setting_key = 'global_generation_enabled';
  
  SELECT (setting_value::TEXT)::BOOLEAN INTO v_emergency_mode
  FROM public.system_controls 
  WHERE setting_key = 'emergency_mode';
  
  IF NOT COALESCE(v_global_enabled, true) OR COALESCE(v_emergency_mode, false) THEN
    can_generate := false;
    reason := 'System generation is currently disabled';
    RETURN;
  END IF;
  
  -- Get user limits (override or template)
  SELECT 
    COALESCE(ulo.daily_preview_limit, lt.daily_preview_limit) as daily_limit,
    COALESCE(ulo.hourly_preview_limit, lt.hourly_preview_limit) as hourly_limit,
    COALESCE(ulo.monthly_preview_limit, lt.monthly_preview_limit) as monthly_limit,
    COALESCE(ulo.is_blocked, false) as is_blocked,
    ulo.block_reason
  INTO v_user_limits
  FROM auth.users u
  LEFT JOIN public.user_limit_overrides ulo ON u.id = ulo.user_id
  LEFT JOIN public.limit_templates lt ON (ulo.template_id = lt.id OR (ulo.template_id IS NULL AND lt.is_default = true))
  WHERE u.id = p_user_id
  LIMIT 1;
  
  -- Check if user is blocked
  IF COALESCE(v_user_limits.is_blocked, false) THEN
    can_generate := false;
    reason := COALESCE(v_user_limits.block_reason, 'User is blocked from generating content');
    RETURN;
  END IF;
  
  -- Get current usage counts
  SELECT 
    SUM(CASE WHEN generation_date = v_current_date THEN previews_generated ELSE 0 END),
    SUM(CASE WHEN generation_date = v_current_date AND generation_hour = v_current_hour THEN previews_generated ELSE 0 END),
    SUM(CASE WHEN generation_date >= date_trunc('month', v_current_date)::DATE THEN previews_generated ELSE 0 END)
  INTO v_daily_count, v_hourly_count, v_monthly_count
  FROM public.user_generation_stats
  WHERE user_id = p_user_id;
  
  v_daily_count := COALESCE(v_daily_count, 0);
  v_hourly_count := COALESCE(v_hourly_count, 0);
  v_monthly_count := COALESCE(v_monthly_count, 0);
  
  -- Check limits
  IF v_daily_count >= COALESCE(v_user_limits.daily_limit, 10) THEN
    can_generate := false;
    reason := 'Daily generation limit exceeded';
  ELSIF v_hourly_count >= COALESCE(v_user_limits.hourly_limit, 3) THEN
    can_generate := false;
    reason := 'Hourly generation limit exceeded';
  ELSIF v_monthly_count >= COALESCE(v_user_limits.monthly_limit, 50) THEN
    can_generate := false;
    reason := 'Monthly generation limit exceeded';
  ELSE
    can_generate := true;
    reason := 'Generation allowed';
  END IF;
  
  -- Build limits info
  limits_info := jsonb_build_object(
    'daily_used', v_daily_count,
    'daily_limit', COALESCE(v_user_limits.daily_limit, 10),
    'hourly_used', v_hourly_count,
    'hourly_limit', COALESCE(v_user_limits.hourly_limit, 3),
    'monthly_used', v_monthly_count,
    'monthly_limit', COALESCE(v_user_limits.monthly_limit, 50)
  );
END;
$function$;

-- Fix check_daily_preview_limit function
CREATE OR REPLACE FUNCTION public.check_daily_preview_limit(p_user_id uuid)
RETURNS TABLE(can_preview boolean, previews_used integer, previews_limit integer, reset_time timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_previews_used INTEGER := 0;
  v_is_pro BOOLEAN := false;
  v_has_api_key BOOLEAN := false;
  v_daily_limit INTEGER := 1; -- Default free tier limit
BEGIN
  -- Check if user has Pro features or own API key
  SELECT EXISTS(
    SELECT 1 FROM public.user_api_keys 
    WHERE user_id = p_user_id 
    AND api_provider = 'openai' 
    AND is_active = true
  ) INTO v_has_api_key;
  
  -- Check current usage for today
  SELECT COALESCE(previews_used, 0) 
  INTO v_previews_used
  FROM public.daily_banner_previews 
  WHERE user_id = p_user_id AND date = CURRENT_DATE;
  
  -- Set limits based on user tier
  IF v_has_api_key THEN
    v_daily_limit := 999; -- Unlimited for users with own API keys
  ELSE
    v_daily_limit := 1; -- Free tier: 1 per day
  END IF;
  
  RETURN QUERY SELECT 
    (v_previews_used < v_daily_limit) as can_preview,
    v_previews_used as previews_used,
    v_daily_limit as previews_limit,
    (CURRENT_DATE + INTERVAL '1 day')::timestamp with time zone as reset_time;
END;
$function$;

-- Fix get_user_token_stats function
CREATE OR REPLACE FUNCTION public.get_user_token_stats(p_user_id uuid)
RETURNS TABLE(current_balance integer, monthly_usage integer, monthly_limit integer, total_purchased integer, total_used integer, banners_generated integer, articles_generated integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(p.token_balance, 0) as current_balance,
    COALESCE((
      SELECT SUM(ABS(amount))
      FROM public.token_transactions tt
      WHERE tt.user_id = p_user_id 
      AND tt.transaction_type = 'usage'
      AND tt.created_at >= date_trunc('month', CURRENT_DATE)
    ), 0)::INTEGER as monthly_usage,
    COALESCE(p.monthly_token_limit, 500) as monthly_limit,
    COALESCE(p.total_tokens_purchased, 0) as total_purchased,
    COALESCE(p.total_tokens_used, 0) as total_used,
    COALESCE((
      SELECT COUNT(*)
      FROM public.ai_service_usage asu
      WHERE asu.user_id = p_user_id 
      AND asu.content_type = 'banner'
      AND asu.created_at >= date_trunc('month', CURRENT_DATE)
    ), 0)::INTEGER as banners_generated,
    COALESCE((
      SELECT COUNT(*)
      FROM public.ai_service_usage asu
      WHERE asu.user_id = p_user_id 
      AND asu.content_type = 'article'
      AND asu.created_at >= date_trunc('month', CURRENT_DATE)
    ), 0)::INTEGER as articles_generated
  FROM public.profiles p
  WHERE p.id = p_user_id;
END;
$function$;

-- Fix handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  base_username TEXT;
  final_username TEXT;
  counter INTEGER := 0;
BEGIN
  -- Generate base username
  base_username := COALESCE(
    NEW.raw_user_meta_data->>'username', 
    NEW.raw_user_meta_data->>'preferred_username', 
    split_part(NEW.email, '@', 1)
  );
  
  -- Ensure username is unique by adding a counter if needed
  final_username := base_username;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) LOOP
    counter := counter + 1;
    final_username := base_username || '_' || counter::TEXT;
  END LOOP;

  -- Insert profile with unique username
  INSERT INTO public.profiles (id, full_name, username, avatar_url, last_login)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    final_username,
    NEW.raw_user_meta_data->>'avatar_url',
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    last_login = now(),
    full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', profiles.full_name),
    avatar_url = COALESCE(NEW.raw_user_meta_data->>'avatar_url', profiles.avatar_url),
    updated_at = now();
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't fail the auth process
    RAISE WARNING 'Failed to create/update profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$function$;

-- Fix handle_new_customer function
CREATE OR REPLACE FUNCTION public.handle_new_customer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.customers (user_id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$function$;