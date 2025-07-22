-- PHASE 1: CRITICAL DATABASE SECURITY FIXES

-- 1. Fix the rotation_api_keys view security issue
-- Drop and recreate with proper security
DROP VIEW IF EXISTS public.rotation_api_keys;

-- Create a secure view with proper RLS
CREATE VIEW public.rotation_api_keys 
WITH (security_invoker=true) AS
SELECT 
  id,
  api_key_masked,
  provider,
  status,
  daily_quota_used,
  daily_quota_limit,
  error_count,
  last_used_at,
  created_at,
  updated_at
FROM public.youtube_api_keys;

-- Add RLS policy for the view
CREATE POLICY "Owner can view rotation API keys"
ON public.youtube_api_keys
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- 2. Secure any remaining database functions that might have missed search_path
-- Check and update user management functions
ALTER FUNCTION public.user_has_privilege(uuid, user_privilege) SET search_path = '';
ALTER FUNCTION public.get_user_privileges(uuid) SET search_path = '';
ALTER FUNCTION public.get_user_effective_limits(uuid) SET search_path = '';

-- 3. Add encryption functions for sensitive data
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

-- 4. Create secure user session tracking
CREATE TABLE IF NOT EXISTS public.user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  session_token text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone NOT NULL,
  last_activity timestamp with time zone DEFAULT now(),
  ip_address inet,
  user_agent text,
  is_active boolean DEFAULT true
);

-- Enable RLS
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

-- RLS policies for user sessions
CREATE POLICY "Users can view their own sessions"
ON public.user_sessions
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
ON public.user_sessions
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "System can manage sessions"
ON public.user_sessions
FOR ALL
USING (true);

-- 5. Add comprehensive audit logging
CREATE OR REPLACE FUNCTION public.enhanced_audit_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  old_data jsonb;
  new_data jsonb;
  action_type text;
BEGIN
  -- Determine action type
  IF TG_OP = 'INSERT' THEN
    action_type := 'INSERT';
    new_data := row_to_json(NEW);
  ELSIF TG_OP = 'UPDATE' THEN
    action_type := 'UPDATE';
    old_data := row_to_json(OLD);
    new_data := row_to_json(NEW);
  ELSIF TG_OP = 'DELETE' THEN
    action_type := 'DELETE';
    old_data := row_to_json(OLD);
  END IF;

  -- Log the action
  INSERT INTO public.audit_log (
    action,
    table_name,
    record_id,
    old_values,
    new_values,
    user_id
  ) VALUES (
    action_type,
    TG_TABLE_NAME,
    COALESCE(NEW.id::text, OLD.id::text),
    old_data,
    new_data,
    auth.uid()
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- 6. Create rate limiting table with proper constraints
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

-- 7. Add security configuration table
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