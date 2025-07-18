-- Add current authenticated user as owner
INSERT INTO public.owner_config (owner_user_id, system_status, created_at, updated_at)
SELECT auth.uid(), 'active', now(), now()
WHERE auth.uid() IS NOT NULL 
AND NOT EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = auth.uid()
);

-- Create a function to check if user is owner
CREATE OR REPLACE FUNCTION public.is_owner(user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;