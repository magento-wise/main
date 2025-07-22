-- Insert a customer record for the current user if it doesn't exist
DO $$
DECLARE
  current_user_id UUID;
  current_user_email TEXT;
BEGIN
  -- Get the current user's ID
  current_user_id := auth.uid();
  
  -- Only proceed if we have a valid user ID
  IF current_user_id IS NOT NULL THEN
    -- Get current user's email
    SELECT email INTO current_user_email FROM auth.users WHERE id = current_user_id;
    
    -- Insert customer record if it doesn't exist
    INSERT INTO public.customers (user_id, email, full_name)
    VALUES (
      current_user_id,
      current_user_email,
      'Current User'
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
END
$$;