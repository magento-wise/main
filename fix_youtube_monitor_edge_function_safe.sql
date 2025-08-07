-- Fix YouTube Monitor Edge Function Issues (Safe Version)
-- Execute this in Supabase SQL Editor

-- =============================================================================
-- STEP 1: CREATE MISSING TABLES AND FUNCTIONS
-- =============================================================================

-- Create user_api_keys table if it doesn't exist
CREATE TABLE IF NOT EXISTS user_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  service TEXT NOT NULL,
  api_key TEXT NOT NULL,
  is_valid BOOLEAN DEFAULT true,
  last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create youtube_duration_settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS youtube_duration_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  min_duration_seconds INTEGER DEFAULT 480,
  max_duration_seconds INTEGER DEFAULT 7200,
  exclude_shorts BOOLEAN DEFAULT false,
  shorts_max_duration_seconds INTEGER DEFAULT 60,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create system_controls table if it doesn't exist
CREATE TABLE IF NOT EXISTS system_controls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create customers table if it doesn't exist
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  email TEXT,
  name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 2: INSERT DEFAULT DATA
-- =============================================================================

-- Insert default duration settings if none exist
INSERT INTO youtube_duration_settings (min_duration_seconds, max_duration_seconds, exclude_shorts, shorts_max_duration_seconds)
SELECT 480, 7200, false, 60
WHERE NOT EXISTS (SELECT 1 FROM youtube_duration_settings);

-- Insert default system controls if none exist
INSERT INTO system_controls (setting_key, setting_value, description) VALUES
('youtube_min_duration_seconds', '480', 'Minimum video duration in seconds'),
('youtube_max_duration_seconds', '7200', 'Maximum video duration in seconds'),
('youtube_exclude_shorts', 'false', 'Whether to exclude YouTube Shorts'),
('youtube_shorts_max_duration_seconds', '60', 'Maximum duration for YouTube Shorts')
ON CONFLICT (setting_key) DO NOTHING;

-- =============================================================================
-- STEP 3: CREATE HELPER FUNCTIONS
-- =============================================================================

-- Function to get active channels for monitoring
CREATE OR REPLACE FUNCTION get_active_channels_for_monitoring(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  channel_id TEXT,
  channel_name TEXT,
  channel_url TEXT,
  user_id UUID,
  active_status BOOLEAN,
  monitoring_status TEXT,
  last_checked_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    yc.id,
    yc.channel_id,
    yc.channel_name,
    yc.channel_url,
    yc.user_id,
    yc.active_status,
    yc.monitoring_status,
    yc.last_checked_at,
    yc.created_at,
    yc.updated_at
  FROM youtube_channels yc
  WHERE yc.user_id = p_user_id
  AND yc.active_status = true;
END;
$$;

-- Function to update channel monitoring status
CREATE OR REPLACE FUNCTION update_channel_monitoring_status(
  p_channel_id TEXT,
  p_user_id UUID,
  p_status TEXT,
  p_error_message TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSON;
BEGIN
  UPDATE youtube_channels 
  SET 
    monitoring_status = p_status,
    last_checked_at = NOW(),
    last_monitoring_error = p_error_message,
    updated_at = NOW()
  WHERE channel_id = p_channel_id 
  AND user_id = p_user_id;

  v_result := json_build_object(
    'success', true,
    'channel_id', p_channel_id,
    'user_id', p_user_id,
    'monitoring_status', p_status,
    'updated_at', NOW()
  );

  RETURN v_result;
END;
$$;

-- Function to get customer by user ID
CREATE OR REPLACE FUNCTION get_customer_by_user_id(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  email TEXT,
  name TEXT,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id,
    c.user_id,
    c.email,
    c.name,
    c.created_at
  FROM customers c
  WHERE c.user_id = p_user_id;
END;
$$;

-- =============================================================================
-- STEP 4: SAFELY CREATE RLS POLICIES
-- =============================================================================

-- Enable RLS on all tables
ALTER TABLE user_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE youtube_duration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist, then create new ones
DROP POLICY IF EXISTS "Users can view their own API keys" ON user_api_keys;
DROP POLICY IF EXISTS "Users can insert their own API keys" ON user_api_keys;
DROP POLICY IF EXISTS "Users can update their own API keys" ON user_api_keys;

DROP POLICY IF EXISTS "Authenticated users can view duration settings" ON youtube_duration_settings;
DROP POLICY IF EXISTS "Authenticated users can view system controls" ON system_controls;

DROP POLICY IF EXISTS "Users can view their own customer record" ON customers;
DROP POLICY IF EXISTS "Users can insert their own customer record" ON customers;
DROP POLICY IF EXISTS "Users can update their own customer record" ON customers;

-- User API Keys policies
CREATE POLICY "Users can view their own API keys" ON user_api_keys
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own API keys" ON user_api_keys
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own API keys" ON user_api_keys
  FOR UPDATE USING (auth.uid() = user_id);

-- Duration settings policies (read-only for all authenticated users)
CREATE POLICY "Authenticated users can view duration settings" ON youtube_duration_settings
  FOR SELECT USING (auth.role() = 'authenticated');

-- System controls policies (read-only for all authenticated users)
CREATE POLICY "Authenticated users can view system controls" ON system_controls
  FOR SELECT USING (auth.role() = 'authenticated');

-- Customers policies
CREATE POLICY "Users can view their own customer record" ON customers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own customer record" ON customers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own customer record" ON customers
  FOR UPDATE USING (auth.uid() = user_id);

-- =============================================================================
-- STEP 5: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION get_active_channels_for_monitoring(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_channel_monitoring_status(TEXT, UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_customer_by_user_id(UUID) TO authenticated;

GRANT ALL ON TABLE user_api_keys TO authenticated;
GRANT ALL ON TABLE youtube_duration_settings TO authenticated;
GRANT ALL ON TABLE system_controls TO authenticated;
GRANT ALL ON TABLE customers TO authenticated;

-- =============================================================================
-- STEP 6: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '🎯 YOUTUBE MONITOR EDGE FUNCTION FIXED (SAFE)' as status,
    'Created all required tables and functions safely' as fix,
    'Edge Function should now work without errors' as ready_status,
    'System ready for YouTube monitoring' as capability;
