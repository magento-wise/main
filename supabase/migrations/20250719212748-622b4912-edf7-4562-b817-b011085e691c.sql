-- First, let's make sure your user has proper owner access
-- Your user ID from the auth.users table: 65517b9b-945c-4a94-8f99-e6bc2f57f511

-- Ensure there's an owner_config record for your user
INSERT INTO public.owner_config (owner_user_id, system_status, global_settings)
VALUES ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'active', '{}')
ON CONFLICT (owner_user_id) DO UPDATE SET
  system_status = 'active',
  updated_at = now();

-- Create a comprehensive user management function that doesn't require direct access to auth.users
CREATE OR REPLACE FUNCTION public.admin_create_user(
  p_email TEXT,
  p_full_name TEXT DEFAULT NULL,
  p_username TEXT DEFAULT NULL,
  p_user_type TEXT DEFAULT 'customer'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id uuid;
  customer_id uuid;
BEGIN
  -- Validate owner access
  IF NOT EXISTS (SELECT 1 FROM public.owner_config WHERE owner_user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized access - owner privileges required';
  END IF;

  -- Generate a UUID for the new user
  new_user_id := gen_random_uuid();
  
  -- Create profile record first
  INSERT INTO public.profiles (id, full_name, username)
  VALUES (
    new_user_id,
    p_full_name,
    COALESCE(p_username, split_part(p_email, '@', 1))
  );
  
  -- If creating a customer, also create customer record
  IF p_user_type = 'customer' THEN
    INSERT INTO public.customers (user_id, email, full_name)
    VALUES (new_user_id, p_email, p_full_name)
    RETURNING id INTO customer_id;
  END IF;
  
  -- Log the action
  INSERT INTO public.admin_action_logs (
    admin_user_id,
    action_type,
    target_user_id,
    action_details
  ) VALUES (
    auth.uid(),
    'CREATE_USER',
    new_user_id,
    jsonb_build_object(
      'email', p_email,
      'user_type', p_user_type,
      'customer_id', customer_id
    )
  );
  
  RETURN new_user_id;
END;
$$;

-- Create function to delete users
CREATE OR REPLACE FUNCTION public.admin_delete_user(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Validate owner access
  IF NOT EXISTS (SELECT 1 FROM public.owner_config WHERE owner_user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized access - owner privileges required';
  END IF;

  -- Don't allow deleting yourself
  IF p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot delete your own account';
  END IF;

  -- Log the action before deletion
  INSERT INTO public.admin_action_logs (
    admin_user_id,
    action_type,
    target_user_id,
    action_details
  ) VALUES (
    auth.uid(),
    'DELETE_USER',
    p_user_id,
    jsonb_build_object('deleted_at', now())
  );

  -- Delete from related tables (cascading deletes should handle most)
  DELETE FROM public.customers WHERE user_id = p_user_id;
  DELETE FROM public.profiles WHERE id = p_user_id;
  
  RETURN true;
END;
$$;

-- Create function to get comprehensive user data for admin
CREATE OR REPLACE FUNCTION public.admin_get_users()
RETURNS TABLE (
  user_id uuid,
  email text,
  full_name text,
  username text,
  user_type text,
  created_at timestamp with time zone,
  last_login timestamp with time zone,
  customer_id uuid,
  company text,
  automation_status text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Validate owner access
  IF NOT EXISTS (SELECT 1 FROM public.owner_config WHERE owner_user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized access - owner privileges required';
  END IF;

  RETURN QUERY
  SELECT 
    p.id as user_id,
    c.email,
    COALESCE(c.full_name, p.full_name) as full_name,
    p.username,
    CASE WHEN c.id IS NOT NULL THEN 'customer' ELSE 'profile_only' END as user_type,
    COALESCE(c.created_at, p.created_at) as created_at,
    p.last_login,
    c.id as customer_id,
    c.company,
    c.automation_status
  FROM public.profiles p
  LEFT JOIN public.customers c ON p.id = c.user_id
  ORDER BY COALESCE(c.created_at, p.created_at) DESC;
END;
$$;