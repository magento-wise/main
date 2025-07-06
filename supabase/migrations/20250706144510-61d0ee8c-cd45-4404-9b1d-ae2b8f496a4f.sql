-- Add RLS policy to allow owners to view all profiles
CREATE POLICY "Owners can view all profiles" 
ON public.profiles 
FOR SELECT 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 
    FROM public.owner_config 
    WHERE owner_config.owner_user_id = auth.uid()
  )
);