-- Add admin policy to allow viewing all customer data for workflow monitoring
CREATE POLICY "Admin can view all customer data" 
ON public.customers 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 
    FROM owner_config 
    WHERE owner_config.owner_user_id = auth.uid()
  )
);