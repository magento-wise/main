-- Fix system_config table issues
-- This script checks and fixes the system_config table that's causing 406 errors

-- Step 1: Check if system_config table exists
SELECT 
    'SYSTEM_CONFIG TABLE CHECK' as step,
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_config') as table_exists;

-- Step 2: Check table structure if it exists
SELECT 
    'SYSTEM_CONFIG STRUCTURE' as step,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'system_config' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 3: Check RLS policies
SELECT 
    'RLS POLICIES CHECK' as step,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'system_config';

-- Step 4: Create system_config table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.system_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  config_key TEXT NOT NULL UNIQUE,
  config_value JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Step 5: Enable RLS
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

-- Step 6: Create RLS policy for owner access
DROP POLICY IF EXISTS "Owner can manage system config" ON public.system_config;
CREATE POLICY "Owner can manage system config" 
ON public.system_config 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM owner_config 
  WHERE owner_config.owner_user_id = auth.uid()
));

-- Step 7: Insert default system config
INSERT INTO public.system_config (config_key, config_value, description) VALUES
('system_health', '{"last_health_check": "' || NOW() || '", "enable_auto_monitoring": true}', 'System health monitoring configuration'),
('enable_auto_monitoring', 'true', 'Enable automatic system monitoring')
ON CONFLICT (config_key) DO UPDATE SET 
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- Step 8: Verify the fix
SELECT 
    'SYSTEM_CONFIG FIXED' as step,
    COUNT(*) as total_configs,
    (SELECT config_value->>'enable_auto_monitoring' FROM system_config WHERE config_key = 'enable_auto_monitoring') as auto_monitoring_enabled;
