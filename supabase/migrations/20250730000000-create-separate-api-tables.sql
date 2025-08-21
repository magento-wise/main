-- Create separate API key tables for better organization
-- This replaces the generic user_api_keys table with specific tables for each API provider

-- Drop the old generic table if it exists
DROP TABLE IF EXISTS user_api_keys;

-- Create Anthropic/Claude API keys table
CREATE TABLE anthropic_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  api_key TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  last_used_at TIMESTAMP WITH TIME ZONE,
  usage_count INTEGER DEFAULT 0,
  model_preference TEXT DEFAULT 'claude-3-5-sonnet-20241022',
  max_tokens INTEGER DEFAULT 4000,
  temperature DECIMAL(3,2) DEFAULT 0.7
);

-- Create OpenAI API keys table
CREATE TABLE openai_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  api_key TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  last_used_at TIMESTAMP WITH TIME ZONE,
  usage_count INTEGER DEFAULT 0,
  model_preference TEXT DEFAULT 'gpt-4o',
  max_tokens INTEGER DEFAULT 4000,
  temperature DECIMAL(3,2) DEFAULT 0.7
);

-- Create YouTube API keys table (enhanced version)
CREATE TABLE youtube_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  api_key TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  last_used_at TIMESTAMP WITH TIME ZONE,
  usage_count INTEGER DEFAULT 0,
  quota_remaining INTEGER,
  quota_reset_at TIMESTAMP WITH TIME ZONE,
  quota_limit INTEGER DEFAULT 10000,
  quota_used INTEGER DEFAULT 0,
  last_quota_check TIMESTAMP WITH TIME ZONE
);

-- Create indexes for better performance
CREATE INDEX idx_anthropic_api_keys_user_id ON anthropic_api_keys(user_id);
CREATE INDEX idx_anthropic_api_keys_active ON anthropic_api_keys(is_active);
CREATE INDEX idx_openai_api_keys_user_id ON openai_api_keys(user_id);
CREATE INDEX idx_openai_api_keys_active ON openai_api_keys(is_active);
CREATE INDEX idx_youtube_api_keys_user_id ON youtube_api_keys(user_id);
CREATE INDEX idx_youtube_api_keys_active ON youtube_api_keys(is_active);

-- Enable RLS on all tables
ALTER TABLE anthropic_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE openai_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE youtube_api_keys ENABLE ROW LEVEL SECURITY;

-- RLS policies for anthropic_api_keys
CREATE POLICY "Users can manage their own Anthropic API keys" 
ON anthropic_api_keys 
FOR ALL 
USING (auth.uid() = user_id);

-- RLS policies for openai_api_keys
CREATE POLICY "Users can manage their own OpenAI API keys" 
ON openai_api_keys 
FOR ALL 
USING (auth.uid() = user_id);

-- RLS policies for youtube_api_keys
CREATE POLICY "Users can manage their own YouTube API keys" 
ON youtube_api_keys 
FOR ALL 
USING (auth.uid() = user_id);

-- Add comments for documentation
COMMENT ON TABLE anthropic_api_keys IS 'Stores Anthropic/Claude API keys for each user';
COMMENT ON TABLE openai_api_keys IS 'Stores OpenAI API keys for each user';
COMMENT ON TABLE youtube_api_keys IS 'Stores YouTube API keys for each user with quota tracking'; 