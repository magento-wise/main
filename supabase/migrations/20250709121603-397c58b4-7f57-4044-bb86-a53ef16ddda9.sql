-- Update RLS policy for system_controls to allow reading global settings
-- Keep admin-only write access but allow all authenticated users to read system settings
DROP POLICY IF EXISTS "Admin can manage system controls" ON public.system_controls;

-- Separate read and write policies for better security
CREATE POLICY "Authenticated users can read system controls"
ON public.system_controls
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admin can manage system controls"
ON public.system_controls
FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = auth.uid()
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = auth.uid()
));