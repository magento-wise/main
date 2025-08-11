-- Create Missing Tables After Restoration
-- This script creates tables that might be missing after database restoration

-- Step 1: Create custom_instructions table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.custom_instructions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    instruction_type TEXT NOT NULL,
    instruction_content TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 2: Create article_previews table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.article_previews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    excerpt TEXT,
    video_id TEXT,
    generation_article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Create article_banners table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.article_banners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
    preview_id UUID REFERENCES public.article_previews(id) ON DELETE CASCADE,
    banner_url TEXT,
    banner_prompt TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 4: Create notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT,
    type TEXT DEFAULT 'info',
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 5: Create publishing_queue table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.publishing_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending',
    scheduled_at TIMESTAMP WITH TIME ZONE,
    published_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 6: Create processing_events table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.processing_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    event_data JSONB DEFAULT '{}',
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 7: Create user_privileges table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.user_privileges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    privilege TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, privilege)
);

-- Step 8: Create owner_config table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.owner_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    system_status TEXT DEFAULT 'active',
    global_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(owner_user_id)
);

-- Step 9: Create system_config table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.system_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_key TEXT UNIQUE NOT NULL,
    config_value JSONB DEFAULT '{}',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 10: Create system_controls table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.system_controls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    control_key TEXT UNIQUE NOT NULL,
    control_value JSONB DEFAULT '{}',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 11: Enable RLS on all new tables
ALTER TABLE public.custom_instructions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_previews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publishing_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processing_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_privileges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.owner_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_controls ENABLE ROW LEVEL SECURITY;

-- Step 12: Create basic RLS policies
-- Custom instructions policies
DROP POLICY IF EXISTS "Users can view own custom instructions" ON public.custom_instructions;
CREATE POLICY "Users can view own custom instructions" ON public.custom_instructions
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own custom instructions" ON public.custom_instructions;
CREATE POLICY "Users can insert own custom instructions" ON public.custom_instructions
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own custom instructions" ON public.custom_instructions;
CREATE POLICY "Users can update own custom instructions" ON public.custom_instructions
    FOR UPDATE USING (auth.uid() = user_id);

-- Step 13: Insert initial system configuration
INSERT INTO public.system_config (config_key, config_value, description) VALUES
('system_health', '{"status": "operational", "last_check": "2025-01-11T13:25:00Z"}', 'System health status'),
('api_limits', '{"daily_limit": 1000, "monthly_limit": 30000}', 'API usage limits'),
('feature_flags', '{"banner_generation": true, "auto_publishing": true}', 'Feature flags')
ON CONFLICT (config_key) DO NOTHING;

-- Step 14: Insert initial system controls
INSERT INTO public.system_controls (control_key, control_value, description) VALUES
('popup_alerts', '{"enabled": true, "types": ["system", "user"]}', 'Popup alert settings'),
('realtime_updates', '{"enabled": true, "interval": 30000}', 'Realtime update settings')
ON CONFLICT (control_key) DO NOTHING;

-- Step 15: Final verification
SELECT 
    'MISSING TABLES CREATED' as step,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public') as total_tables,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_instructions') 
        THEN 'custom_instructions table created'
        ELSE 'custom_instructions table missing'
    END as custom_instructions_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'article_previews') 
        THEN 'article_previews table created'
        ELSE 'article_previews table missing'
    END as article_previews_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications') 
        THEN 'notifications table created'
        ELSE 'notifications table missing'
    END as notifications_status;
