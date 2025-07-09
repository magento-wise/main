-- Create a comprehensive privilege system

-- First, create an enum for available privileges
CREATE TYPE public.user_privilege AS ENUM (
  'admin_full_access',
  'view_all_users',
  'manage_users',
  'delete_users',
  'view_content',
  'manage_content',
  'delete_content',
  'view_analytics',
  'manage_system_settings',
  'manage_api_keys',
  'view_audit_logs',
  'manage_developers',
  'view_financial_data',
  'manage_notifications'
);

-- Create user_privileges table
CREATE TABLE public.user_privileges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  privilege user_privilege NOT NULL,
  granted_by UUID NULL, -- Who granted this privilege
  granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NULL,
  is_active BOOLEAN DEFAULT true,
  notes TEXT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, privilege)
);

-- Enable RLS on user_privileges
ALTER TABLE public.user_privileges ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_privileges
CREATE POLICY "Admins can view all privileges" 
ON public.user_privileges 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_config.owner_user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM public.user_privileges up
    WHERE up.user_id = auth.uid() 
    AND up.privilege = 'admin_full_access'
    AND up.is_active = true
    AND (up.expires_at IS NULL OR up.expires_at > NOW())
  )
);

CREATE POLICY "Admins can manage all privileges" 
ON public.user_privileges 
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_config.owner_user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM public.user_privileges up
    WHERE up.user_id = auth.uid() 
    AND up.privilege = 'admin_full_access'
    AND up.is_active = true
    AND (up.expires_at IS NULL OR up.expires_at > NOW())
  )
);

-- Create helper function to check if user has a specific privilege
CREATE OR REPLACE FUNCTION public.user_has_privilege(
  p_user_id UUID,
  p_privilege user_privilege
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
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
$$;

-- Create function to get all user privileges
CREATE OR REPLACE FUNCTION public.get_user_privileges(p_user_id UUID)
RETURNS TABLE(privilege_name TEXT, granted_at TIMESTAMP WITH TIME ZONE, expires_at TIMESTAMP WITH TIME ZONE)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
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
$$;

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_user_privileges_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_privileges_updated_at
    BEFORE UPDATE ON public.user_privileges
    FOR EACH ROW
    EXECUTE FUNCTION public.update_user_privileges_updated_at();

-- Insert default privileges for existing owners
INSERT INTO public.user_privileges (user_id, privilege, granted_by, notes)
SELECT 
  owner_user_id,
  'admin_full_access'::user_privilege,
  owner_user_id, -- Self-granted
  'Migrated from owner_config table'
FROM public.owner_config
ON CONFLICT (user_id, privilege) DO NOTHING;

-- Create indexes for better performance
CREATE INDEX idx_user_privileges_user_id ON public.user_privileges(user_id);
CREATE INDEX idx_user_privileges_privilege ON public.user_privileges(privilege);
CREATE INDEX idx_user_privileges_active ON public.user_privileges(user_id, is_active, expires_at);