-- Fix Table Structure
-- This script checks table structure and fixes any issues

-- Step 1: Check what columns exist in system_config
SELECT 
    'SYSTEM_CONFIG COLUMNS' as step,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'system_config'
ORDER BY ordinal_position;

-- Step 2: Check what columns exist in system_controls
SELECT 
    'SYSTEM_CONTROLS COLUMNS' as step,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'system_controls'
ORDER BY ordinal_position;

-- Step 3: Check what columns exist in custom_instructions
SELECT 
    'CUSTOM_INSTRUCTIONS COLUMNS' as step,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'custom_instructions'
ORDER BY ordinal_position;

-- Step 4: Create custom_instructions table with correct structure
DROP TABLE IF EXISTS public.custom_instructions CASCADE;
CREATE TABLE public.custom_instructions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    instruction_type TEXT NOT NULL,
    instruction_content TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 5: Create system_config table with correct structure
DROP TABLE IF EXISTS public.system_config CASCADE;
CREATE TABLE public.system_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_key TEXT UNIQUE NOT NULL,
    config_value JSONB DEFAULT '{}',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 6: Create system_controls table with correct structure
DROP TABLE IF EXISTS public.system_controls CASCADE;
CREATE TABLE public.system_controls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    control_key TEXT UNIQUE NOT NULL,
    control_value JSONB DEFAULT '{}',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 7: Enable RLS on tables
ALTER TABLE public.custom_instructions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_controls ENABLE ROW LEVEL SECURITY;

-- Step 8: Create RLS policies for custom_instructions
DROP POLICY IF EXISTS "Users can view own custom instructions" ON public.custom_instructions;
CREATE POLICY "Users can view own custom instructions" ON public.custom_instructions
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own custom instructions" ON public.custom_instructions;
CREATE POLICY "Users can insert own custom instructions" ON public.custom_instructions
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own custom instructions" ON public.custom_instructions;
CREATE POLICY "Users can update own custom instructions" ON public.custom_instructions
    FOR UPDATE USING (auth.uid() = user_id);

-- Step 9: Insert initial system configuration
INSERT INTO public.system_config (config_key, config_value, description) VALUES
('system_health', '{"status": "operational", "last_check": "2025-01-11T13:30:00Z"}', 'System health status'),
('api_limits', '{"daily_limit": 1000, "monthly_limit": 30000}', 'API usage limits'),
('feature_flags', '{"banner_generation": true, "auto_publishing": true}', 'Feature flags');

-- Step 10: Insert initial system controls
INSERT INTO public.system_controls (control_key, control_value, description) VALUES
('popup_alerts', '{"enabled": true, "types": ["system", "user"]}', 'Popup alert settings'),
('realtime_updates', '{"enabled": true, "interval": 30000}', 'Realtime update settings');

-- Step 11: Final verification
SELECT 
    'TABLES FIXED' as step,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public') as total_tables,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_instructions') 
        THEN 'custom_instructions table ready'
        ELSE 'custom_instructions table missing'
    END as custom_instructions_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_config') 
        THEN 'system_config table ready'
        ELSE 'system_config table missing'
    END as system_config_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_controls') 
        THEN 'system_controls table ready'
        ELSE 'system_controls table missing'
    END as system_controls_status;

-- Step 12: Show table contents
SELECT 
    'SYSTEM_CONFIG DATA' as step,
    config_key,
    config_value,
    description
FROM public.system_config
ORDER BY config_key;

SELECT 
    'SYSTEM_CONTROLS DATA' as step,
    control_key,
    control_value,
    description
FROM public.system_controls
ORDER BY control_key;
