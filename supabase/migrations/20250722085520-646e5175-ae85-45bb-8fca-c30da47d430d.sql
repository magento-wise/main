-- Create user_api_keys table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.user_api_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  api_provider TEXT NOT NULL,
  api_name TEXT,
  api_key TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_used_at TIMESTAMP WITH TIME ZONE,
  usage_count INTEGER NOT NULL DEFAULT 0,
  daily_usage INTEGER NOT NULL DEFAULT 0,
  monthly_usage INTEGER NOT NULL DEFAULT 0,
  daily_limit INTEGER,
  monthly_limit INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  error_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  quota_reset_at TIMESTAMP WITH TIME ZONE,
  response_time_ms INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Constraints
  CONSTRAINT unique_user_provider_name UNIQUE(user_id, api_provider, api_name)
);

-- Enable RLS on user_api_keys
ALTER TABLE public.user_api_keys ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can manage their own API keys" ON public.user_api_keys;
DROP POLICY IF EXISTS "System can manage all API keys" ON public.user_api_keys;

-- Create RLS policies for user_api_keys
CREATE POLICY "Users can manage their own API keys"
  ON public.user_api_keys
  FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "System can manage all API keys"
  ON public.user_api_keys
  FOR ALL
  USING (true);

-- Check if foreign key constraint exists and add it if not
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_api_key_validations_user_api_keys'
    ) THEN
        ALTER TABLE public.api_key_validations 
        ADD CONSTRAINT fk_api_key_validations_user_api_keys 
        FOREIGN KEY (api_key_id) REFERENCES public.user_api_keys(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_api_keys_user_provider ON public.user_api_keys(user_id, api_provider);
CREATE INDEX IF NOT EXISTS idx_user_api_keys_status ON public.user_api_keys(status);
CREATE INDEX IF NOT EXISTS idx_user_api_keys_active ON public.user_api_keys(is_active);

-- Create updated_at trigger for user_api_keys
CREATE OR REPLACE FUNCTION public.update_user_api_keys_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS update_user_api_keys_updated_at ON public.user_api_keys;
CREATE TRIGGER update_user_api_keys_updated_at
  BEFORE UPDATE ON public.user_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION public.update_user_api_keys_updated_at();