-- Add Admin User
-- This migration creates an admin user for the system

-- First, let's make sure we have the auth schema available
-- Insert admin user into auth.users table
INSERT INTO auth.users (
  id,
  instance_id,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  role,
  aud,
  confirmation_token,
  email_change_token_new,
  recovery_token,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  last_sign_in_at,
  phone,
  phone_confirmed_at,
  phone_change,
  phone_change_token,
  phone_change_sent_at,
  confirmed_at,
  email_change,
  email_change_token_current,
  email_change_confirm_status,
  banned_until,
  reauthentication_token,
  reauthentication_sent_at,
  is_sso_user,
  deleted_at
) VALUES (
  gen_random_uuid(),
  '00000000-0000-0000-0000-000000000000',
  'yacov@ygl.co.il',
  crypt('4515yyUU', gen_salt('bf')), -- Hash the password
  now(),
  now(),
  now(),
  'authenticated',
  'authenticated',
  '',
  '',
  '',
  '{"provider": "email", "providers": ["email"]}',
  '{"name": "Yacov", "role": "admin"}',
  false,
  now(),
  null,
  null,
  '',
  '',
  null,
  now(),
  '',
  '',
  0,
  null,
  '',
  null,
  false,
  null
) ON CONFLICT (email) DO NOTHING;

-- Get the user ID for the admin user
DO $$
DECLARE
    admin_user_id UUID;
BEGIN
    -- Get the admin user ID
    SELECT id INTO admin_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il';
    
    -- Insert into users table if it exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
        INSERT INTO users (
            id,
            email,
            role,
            created_at,
            updated_at,
            metadata
        ) VALUES (
            admin_user_id,
            'yacov@ygl.co.il',
            'admin',
            now(),
            now(),
            '{"name": "Yacov", "company": "YGL", "is_admin": true}'
        ) ON CONFLICT (id) DO UPDATE SET
            role = 'admin',
            metadata = '{"name": "Yacov", "company": "YGL", "is_admin": true}',
            updated_at = now();
    END IF;
    
    -- Insert into user_roles table if it exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles') THEN
        INSERT INTO user_roles (
            user_id,
            role,
            granted_by,
            granted_at
        ) VALUES (
            admin_user_id,
            'admin',
            admin_user_id,
            now()
        ) ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
    
    -- Insert into customers table if it exists (for the sales call system)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customers') THEN
        INSERT INTO customers (
            id,
            user_id,
            company_name,
            contact_email,
            subscription_tier,
            created_at,
            updated_at,
            metadata
        ) VALUES (
            gen_random_uuid(),
            admin_user_id,
            'YGL Living Well LTD',
            'yacov@ygl.co.il',
            'enterprise',
            now(),
            now(),
            '{"admin_user": true, "full_access": true}'
        ) ON CONFLICT (user_id) DO UPDATE SET
            subscription_tier = 'enterprise',
            metadata = '{"admin_user": true, "full_access": true}',
            updated_at = now();
    END IF;
END $$;

-- Create a function to ensure admin access
CREATE OR REPLACE FUNCTION ensure_admin_access()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    admin_user_id UUID;
BEGIN
    -- Get admin user ID
    SELECT id INTO admin_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il';
    
    IF admin_user_id IS NOT NULL THEN
        -- Update user metadata to ensure admin role
        UPDATE auth.users 
        SET raw_user_meta_data = jsonb_set(
            COALESCE(raw_user_meta_data, '{}'),
            '{role}',
            '"admin"'
        )
        WHERE id = admin_user_id;
        
        -- Ensure admin has access to all tables by updating RLS policies
        -- This will be handled by the existing RLS policies that check for admin role
    END IF;
END;
$$;

-- Run the function to ensure admin access
SELECT ensure_admin_access();

-- Create a view for easy admin verification
CREATE OR REPLACE VIEW admin_users AS
SELECT 
    u.id,
    u.email,
    u.created_at,
    u.last_sign_in_at,
    u.raw_user_meta_data->>'role' as role,
    CASE 
        WHEN u.raw_user_meta_data->>'role' = 'admin' THEN true
        ELSE false
    END as is_admin
FROM auth.users u
WHERE u.raw_user_meta_data->>'role' = 'admin'
   OR u.email = 'yacov@ygl.co.il';

-- Grant access to the admin view
GRANT SELECT ON admin_users TO authenticated;

-- Add a comment
COMMENT ON VIEW admin_users IS 'View showing admin users in the system';

-- Create a function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN (
        SELECT COALESCE(
            (auth.jwt() ->> 'role') = 'admin' OR
            (auth.jwt() ->> 'email') = 'yacov@ygl.co.il' OR
            EXISTS (
                SELECT 1 FROM auth.users 
                WHERE id = auth.uid() 
                AND (
                    raw_user_meta_data->>'role' = 'admin' OR
                    email = 'yacov@ygl.co.il'
                )
            ),
            false
        )
    );
END;
$$;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;

-- Update existing RLS policies to include admin check
-- This will allow admin to bypass most restrictions

-- Create a helper function for admin or owner access
CREATE OR REPLACE FUNCTION admin_or_owner(owner_id UUID)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN (
        is_admin() OR 
        auth.uid() = owner_id
    );
END;
$$;

GRANT EXECUTE ON FUNCTION admin_or_owner(UUID) TO authenticated;

-- Log the admin user creation
INSERT INTO audit_logs (
    user_id,
    action,
    resource_type,
    resource_id,
    details,
    ip_address,
    user_agent,
    created_at
) 
SELECT 
    u.id,
    'admin_user_created',
    'user',
    u.id::text,
    jsonb_build_object(
        'email', u.email,
        'role', 'admin',
        'created_by', 'system_migration'
    ),
    '127.0.0.1',
    'System Migration',
    now()
FROM auth.users u 
WHERE u.email = 'yacov@ygl.co.il';