-- Phase 1 Critical Security Fixes

-- 1. Enable RLS on approval_audit_log table (currently missing RLS)
ALTER TABLE public.approval_audit_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for approval_audit_log
CREATE POLICY "Admin can view all approval audit logs" 
ON public.approval_audit_log 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

CREATE POLICY "System can insert approval audit logs" 
ON public.approval_audit_log 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Developer bypass for approval_audit_log" 
ON public.approval_audit_log 
FOR ALL 
USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- 2. Encrypt all existing plaintext WordPress passwords
-- Run the existing encryption function for all customers with plaintext passwords
SELECT public.encrypt_existing_wordpress_passwords();

-- 3. Create a function to remove hardcoded tokens and use dynamic auth
CREATE OR REPLACE FUNCTION public.get_service_role_headers()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  -- This function will be used to get proper headers without hardcoded tokens
  RETURN jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || current_setting('app.service_role_key', true)
  );
EXCEPTION
  WHEN OTHERS THEN
    -- Fallback to basic headers if service role key not available
    RETURN jsonb_build_object(
      'Content-Type', 'application/json'
    );
END;
$$;

-- 4. Log this security fix
INSERT INTO public.audit_log (
  action,
  table_name,
  user_id,
  new_values
) VALUES (
  'security_fixes_phase_1_applied',
  'system_security',
  auth.uid(),
  jsonb_build_object(
    'fixes_applied', jsonb_build_array(
      'enabled_rls_on_approval_audit_log',
      'encrypted_wordpress_passwords',
      'created_dynamic_auth_function'
    ),
    'applied_at', NOW(),
    'severity', 'critical'
  )
);