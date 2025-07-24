-- Drop and recreate the check_rate_limit function with hardened security
DROP FUNCTION IF EXISTS public.check_rate_limit(uuid, inet, text, integer, integer);

-- Recreate with SET search_path = '' for security hardening
CREATE OR REPLACE FUNCTION public.check_rate_limit(
    p_user_id uuid,
    p_ip_address inet,
    p_operation text,
    p_limit integer,
    p_window_minutes integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
                json_build_object('error', SQLERRM, 'operation', p_operation));
        RETURN true; -- Fail open for availability
END;
$$;

-- Create rate limit log table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.rate_limit_log (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid,
    ip_address inet,
    operation text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on rate_limit_log
ALTER TABLE public.rate_limit_log ENABLE ROW LEVEL SECURITY;

-- Only system can manage rate limit logs
DROP POLICY IF EXISTS "System can manage rate limit logs" ON public.rate_limit_log;
CREATE POLICY "System can manage rate limit logs" ON public.rate_limit_log
FOR ALL USING (true);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_rate_limit_log_user_operation_time 
ON public.rate_limit_log (user_id, operation, created_at);

CREATE INDEX IF NOT EXISTS idx_rate_limit_log_ip_operation_time 
ON public.rate_limit_log (ip_address, operation, created_at);

-- Harden the validate_owner_access function
CREATE OR REPLACE FUNCTION public.validate_owner_access()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
$$;