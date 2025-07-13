-- Create API key validation tracking system
CREATE TABLE public.api_key_validations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  api_provider TEXT NOT NULL,
  api_key_id UUID NOT NULL,
  validation_status TEXT NOT NULL DEFAULT 'pending', -- 'valid', 'invalid', 'pending', 'needs_attention'
  last_validated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  failure_count INTEGER NOT NULL DEFAULT 0,
  next_retry_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  response_time_ms INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Constraints
  CONSTRAINT unique_user_api_provider UNIQUE(user_id, api_provider, api_key_id),
  CONSTRAINT valid_status CHECK (validation_status IN ('valid', 'invalid', 'pending', 'needs_attention'))
);

-- Enable RLS
ALTER TABLE public.api_key_validations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own API validations"
  ON public.api_key_validations
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can manage all API validations"
  ON public.api_key_validations
  FOR ALL
  USING (true);

-- Create indexes for performance
CREATE INDEX idx_api_key_validations_user_provider ON public.api_key_validations(user_id, api_provider);
CREATE INDEX idx_api_key_validations_status ON public.api_key_validations(validation_status);
CREATE INDEX idx_api_key_validations_next_retry ON public.api_key_validations(next_retry_at);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION public.update_api_key_validations_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER update_api_key_validations_updated_at
  BEFORE UPDATE ON public.api_key_validations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_api_key_validations_updated_at();