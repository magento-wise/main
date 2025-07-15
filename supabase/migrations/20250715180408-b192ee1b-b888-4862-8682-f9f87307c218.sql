-- Enable RLS on user_prompt_overrides table
ALTER TABLE public.user_prompt_overrides ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_prompt_overrides
CREATE POLICY "Users can insert their own prompt overrides" 
ON public.user_prompt_overrides 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own prompt overrides" 
ON public.user_prompt_overrides 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own prompt overrides" 
ON public.user_prompt_overrides 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own prompt overrides" 
ON public.user_prompt_overrides 
FOR DELETE 
USING (auth.uid() = user_id);

-- Allow system/admin access for edge functions
CREATE POLICY "System can insert prompt overrides" 
ON public.user_prompt_overrides 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "System can update prompt overrides" 
ON public.user_prompt_overrides 
FOR UPDATE 
USING (true);