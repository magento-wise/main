-- Create user_api_keys table with basic structure
CREATE TABLE IF NOT EXISTS public.user_api_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  api_provider TEXT NOT NULL,
  api_name TEXT,
  api_key TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_used_at TIMESTAMP WITH TIME ZONE,
  usage_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on user_api_keys
ALTER TABLE public.user_api_keys ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_api_keys
DROP POLICY IF EXISTS "Users can manage their own API keys" ON public.user_api_keys;
DROP POLICY IF EXISTS "System can manage all API keys" ON public.user_api_keys;

CREATE POLICY "Users can manage their own API keys"
  ON public.user_api_keys
  FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "System can manage all API keys"
  ON public.user_api_keys
  FOR ALL
  USING (true);

-- Add foreign key constraint from api_key_validations to user_api_keys
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_api_key_validations_user_api_keys'
        AND table_name = 'api_key_validations'
    ) THEN
        ALTER TABLE public.api_key_validations 
        ADD CONSTRAINT fk_api_key_validations_user_api_keys 
        FOREIGN KEY (api_key_id) REFERENCES public.user_api_keys(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_api_keys_user_provider ON public.user_api_keys(user_id, api_provider);
CREATE INDEX IF NOT EXISTS idx_user_api_keys_active ON public.user_api_keys(is_active);