-- Create user_api_keys table for individual user API key management
CREATE TABLE public.user_api_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  api_provider TEXT NOT NULL, -- 'openai', 'claude', 'youtube', 'eleven_labs', 'huggingface', etc.
  api_key TEXT NOT NULL,
  api_name TEXT, -- Optional display name like "My OpenAI Key"
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_used_at TIMESTAMP WITH TIME ZONE,
  usage_count INTEGER DEFAULT 0,
  UNIQUE(user_id, api_provider, api_name)
);

-- Enable RLS
ALTER TABLE public.user_api_keys ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Users can only see and manage their own API keys
CREATE POLICY "Users can view their own API keys" 
ON public.user_api_keys 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own API keys" 
ON public.user_api_keys 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own API keys" 
ON public.user_api_keys 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own API keys" 
ON public.user_api_keys 
FOR DELETE 
USING (auth.uid() = user_id);

-- Owner can view all API keys for system management
CREATE POLICY "Owner can view all API keys" 
ON public.user_api_keys 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM owner_config 
  WHERE owner_user_id = auth.uid()
));

-- Create trigger for updated_at
CREATE TRIGGER update_user_api_keys_updated_at
  BEFORE UPDATE ON public.user_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_user_api_keys_user_provider ON public.user_api_keys(user_id, api_provider);
CREATE INDEX idx_user_api_keys_active ON public.user_api_keys(user_id, is_active) WHERE is_active = true;