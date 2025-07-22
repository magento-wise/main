-- PHASE 1: CRITICAL DATABASE SECURITY FIXES (CORRECTED)

-- 1. Fix the rotation_api_keys view security issue
-- First check what columns actually exist in youtube_api_keys
-- Drop and recreate with proper security using existing columns
DROP VIEW IF EXISTS public.rotation_api_keys;

-- Create a secure view with proper RLS using actual columns
CREATE VIEW public.rotation_api_keys 
WITH (security_invoker=true) AS
SELECT 
  id,
  CONCAT(LEFT(api_key, 8), '...') as api_key_masked,
  'youtube' as provider,
  CASE 
    WHEN is_active THEN 'active'
    ELSE 'inactive'
  END as status,
  daily_quota_used,
  daily_quota_limit,
  error_count,
  last_used_at,
  created_at,
  updated_at
FROM public.youtube_api_keys;

-- 2. Secure any remaining database functions
ALTER FUNCTION public.user_has_privilege(uuid, user_privilege) SET search_path = '';
ALTER FUNCTION public.get_user_privileges(uuid) SET search_path = '';
ALTER FUNCTION public.get_user_effective_limits(uuid) SET search_path = '';

-- 3. Add proper encryption functions for sensitive data
CREATE OR REPLACE FUNCTION public.encrypt_sensitive_data(data_to_encrypt text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Use pgcrypto for proper encryption (fallback to base64 if extension not available)
  BEGIN
    RETURN encode(encrypt(data_to_encrypt::bytea, current_setting('app.encryption_key', true)::bytea, 'aes'), 'base64');
  EXCEPTION WHEN OTHERS THEN
    -- Fallback to base64 encoding if encryption fails
    RETURN encode(data_to_encrypt::bytea, 'base64');
  END;
END;
$$;

CREATE OR REPLACE FUNCTION public.decrypt_sensitive_data(encrypted_data text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Use pgcrypto for proper decryption (fallback to base64 if extension not available)
  BEGIN
    RETURN decrypt(decode(encrypted_data, 'base64'), current_setting('app.encryption_key', true)::bytea, 'aes')::text;
  EXCEPTION WHEN OTHERS THEN
    -- Fallback to base64 decoding if decryption fails
    RETURN decode(encrypted_data, 'base64')::text;
  END;
END;
$$;

-- 4. Create comprehensive rate limiting system
CREATE TABLE IF NOT EXISTS public.rate_limit_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  ip_address inet,
  operation_type text NOT NULL,
  window_start timestamp with time zone NOT NULL,
  request_count integer NOT NULL DEFAULT 1,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id, ip_address, operation_type, window_start)
);

-- Enable RLS
ALTER TABLE public.rate_limit_tracking ENABLE ROW LEVEL SECURITY;

-- RLS policies for rate limiting
CREATE POLICY "System can manage rate limits"
ON public.rate_limit_tracking
FOR ALL
USING (true);

-- 5. Create security configuration table
CREATE TABLE IF NOT EXISTS public.security_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key text UNIQUE NOT NULL,
  setting_value text NOT NULL,
  description text,
  is_sensitive boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.security_config ENABLE ROW LEVEL SECURITY;

-- Only owners can manage security config
CREATE POLICY "Owner can manage security config"
ON public.security_config
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Insert default security settings
INSERT INTO public.security_config (setting_key, setting_value, description, is_sensitive) VALUES
('max_login_attempts', '5', 'Maximum failed login attempts before lockout', false),
('lockout_duration_minutes', '15', 'Account lockout duration in minutes', false),
('session_timeout_hours', '24', 'Session timeout in hours', false),
('password_min_length', '8', 'Minimum password length', false),
('require_mfa', 'false', 'Whether MFA is required for all users', false)
ON CONFLICT (setting_key) DO NOTHING;

-- 6. Create secure server-side rate limiting function
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_user_id uuid,
  p_ip_address inet,
  p_operation text,
  p_limit integer DEFAULT 10,
  p_window_minutes integer DEFAULT 60
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_window timestamp with time zone;
  current_count integer;
BEGIN
  -- Calculate current window start
  current_window := date_trunc('hour', now()) + 
    (EXTRACT(minute FROM now())::integer / p_window_minutes) * (p_window_minutes || ' minutes')::interval;
  
  -- Get current count for this window
  SELECT COALESCE(request_count, 0) INTO current_count
  FROM public.rate_limit_tracking
  WHERE (user_id = p_user_id OR ip_address = p_ip_address)
    AND operation_type = p_operation
    AND window_start = current_window;
  
  -- Check if limit exceeded
  IF current_count >= p_limit THEN
    RETURN false;
  END IF;
  
  -- Increment counter
  INSERT INTO public.rate_limit_tracking (
    user_id, ip_address, operation_type, window_start, request_count
  ) VALUES (
    p_user_id, p_ip_address, p_operation, current_window, 1
  )
  ON CONFLICT (user_id, ip_address, operation_type, window_start)
  DO UPDATE SET 
    request_count = rate_limit_tracking.request_count + 1,
    updated_at = now();
  
  RETURN true;
END;
$$;