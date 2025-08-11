-- Create All Essential Tables
-- This script creates all essential tables from scratch

-- Step 1: Create customers table (core user data)
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    company_name TEXT,
    plan TEXT DEFAULT 'free',
    automation_status TEXT DEFAULT 'active',
    strategy_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id),
    UNIQUE(email)
);

-- Step 2: Create youtube_channels table
CREATE TABLE IF NOT EXISTS public.youtube_channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    channel_id TEXT UNIQUE NOT NULL,
    channel_name TEXT,
    channel_url TEXT,
    active_status BOOLEAN DEFAULT true,
    monitoring_enabled BOOLEAN DEFAULT true,
    monitoring_status TEXT DEFAULT 'active',
    min_views_threshold INTEGER DEFAULT 1000,
    next_scan_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '12 hours'),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Create articles table
CREATE TABLE IF NOT EXISTS public.articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT,
    excerpt TEXT,
    status TEXT DEFAULT 'draft',
    workflow_stage TEXT DEFAULT 'draft',
    video_id TEXT,
    source_channel_id UUID,
    banner_id UUID,
    preview_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 4: Create custom_instructions table
CREATE TABLE IF NOT EXISTS public.custom_instructions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    instruction_type TEXT NOT NULL,
    instruction_content TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 5: Create owner_config table
CREATE TABLE IF NOT EXISTS public.owner_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    system_status TEXT DEFAULT 'active',
    global_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(owner_user_id)
);

-- Step 6: Create system_config table
CREATE TABLE IF NOT EXISTS public.system_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_key TEXT UNIQUE NOT NULL,
    config_value JSONB DEFAULT '{}',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 7: Create platform_api_keys table
CREATE TABLE IF NOT EXISTS public.platform_api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    platform_name TEXT NOT NULL,
    api_key TEXT,
    api_secret TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 8: Create global_scripts table
CREATE TABLE IF NOT EXISTS public.global_scripts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    script_name TEXT UNIQUE NOT NULL,
    script_content TEXT,
    position TEXT DEFAULT 'head',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 9: Create system_controls table
CREATE TABLE IF NOT EXISTS public.system_controls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    control_key TEXT UNIQUE NOT NULL,
    control_value JSONB DEFAULT '{}',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 10: Create article_previews table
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

-- Step 11: Create article_banners table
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

-- Step 12: Create notifications table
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

-- Step 13: Create publishing_queue table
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

-- Step 14: Create processing_events table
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

-- Step 15: Create user_privileges table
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

-- Step 16: Enable RLS on all tables
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.youtube_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_instructions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.owner_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_scripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_previews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publishing_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processing_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_privileges ENABLE ROW LEVEL SECURITY;

-- Step 17: Create RLS policies for all tables
-- Customers policies
DROP POLICY IF EXISTS "Users can view own customer record" ON public.customers;
CREATE POLICY "Users can view own customer record" ON public.customers
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own customer record" ON public.customers;
CREATE POLICY "Users can update own customer record" ON public.customers
    FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own customer record" ON public.customers;
CREATE POLICY "Users can insert own customer record" ON public.customers
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- YouTube channels policies
DROP POLICY IF EXISTS "Users can view own channels" ON public.youtube_channels;
CREATE POLICY "Users can view own channels" ON public.youtube_channels
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own channels" ON public.youtube_channels;
CREATE POLICY "Users can insert own channels" ON public.youtube_channels
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own channels" ON public.youtube_channels;
CREATE POLICY "Users can update own channels" ON public.youtube_channels
    FOR UPDATE USING (auth.uid() = user_id);

-- Articles policies
DROP POLICY IF EXISTS "Users can view own articles" ON public.articles;
CREATE POLICY "Users can view own articles" ON public.articles
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own articles" ON public.articles;
CREATE POLICY "Users can insert own articles" ON public.articles
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own articles" ON public.articles;
CREATE POLICY "Users can update own articles" ON public.articles
    FOR UPDATE USING (auth.uid() = user_id);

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

-- Owner config policies
DROP POLICY IF EXISTS "Owners can manage owner config" ON public.owner_config;
CREATE POLICY "Owners can manage owner config" ON public.owner_config
    FOR ALL USING (auth.uid() = owner_user_id);

-- Article previews policies
DROP POLICY IF EXISTS "Users can view own previews" ON public.article_previews;
CREATE POLICY "Users can view own previews" ON public.article_previews
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own previews" ON public.article_previews;
CREATE POLICY "Users can insert own previews" ON public.article_previews
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own previews" ON public.article_previews;
CREATE POLICY "Users can update own previews" ON public.article_previews
    FOR UPDATE USING (auth.uid() = user_id);

-- Article banners policies
DROP POLICY IF EXISTS "Users can view own banners" ON public.article_banners;
CREATE POLICY "Users can view own banners" ON public.article_banners
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own banners" ON public.article_banners;
CREATE POLICY "Users can insert own banners" ON public.article_banners
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own banners" ON public.article_banners;
CREATE POLICY "Users can update own banners" ON public.article_banners
    FOR UPDATE USING (auth.uid() = user_id);

-- Notifications policies
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own notifications" ON public.notifications;
CREATE POLICY "Users can insert own notifications" ON public.notifications
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- Publishing queue policies
DROP POLICY IF EXISTS "Users can view own publishing queue" ON public.publishing_queue;
CREATE POLICY "Users can view own publishing queue" ON public.publishing_queue
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own publishing queue" ON public.publishing_queue;
CREATE POLICY "Users can insert own publishing queue" ON public.publishing_queue
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own publishing queue" ON public.publishing_queue;
CREATE POLICY "Users can update own publishing queue" ON public.publishing_queue
    FOR UPDATE USING (auth.uid() = user_id);

-- Processing events policies
DROP POLICY IF EXISTS "Users can view own processing events" ON public.processing_events;
CREATE POLICY "Users can view own processing events" ON public.processing_events
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own processing events" ON public.processing_events;
CREATE POLICY "Users can insert own processing events" ON public.processing_events
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own processing events" ON public.processing_events;
CREATE POLICY "Users can update own processing events" ON public.processing_events
    FOR UPDATE USING (auth.uid() = user_id);

-- User privileges policies
DROP POLICY IF EXISTS "Users can view own privileges" ON public.user_privileges;
CREATE POLICY "Users can view own privileges" ON public.user_privileges
    FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own privileges" ON public.user_privileges;
CREATE POLICY "Users can insert own privileges" ON public.user_privileges
    FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own privileges" ON public.user_privileges;
CREATE POLICY "Users can update own privileges" ON public.user_privileges
    FOR UPDATE USING (auth.uid() = user_id);

-- Step 18: Insert initial system configuration
INSERT INTO public.system_config (config_key, config_value, description) VALUES
('system_health', '{"status": "operational", "last_check": "2025-01-11T13:00:00Z"}', 'System health status'),
('api_limits', '{"daily_limit": 1000, "monthly_limit": 30000}', 'API usage limits'),
('feature_flags', '{"banner_generation": true, "auto_publishing": true}', 'Feature flags')
ON CONFLICT (config_key) DO NOTHING;

-- Step 19: Insert initial system controls
INSERT INTO public.system_controls (control_key, control_value, description) VALUES
('popup_alerts', '{"enabled": true, "types": ["system", "user"]}', 'Popup alert settings'),
('realtime_updates', '{"enabled": true, "interval": 30000}', 'Realtime update settings')
ON CONFLICT (control_key) DO NOTHING;

-- Step 20: Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON public.customers(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers(email);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON public.youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON public.articles(user_id);
CREATE INDEX IF NOT EXISTS idx_articles_status ON public.articles(status);
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON public.article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_publishing_queue_user_id ON public.publishing_queue(user_id);

-- Step 21: Create email-based user lookup functions
CREATE OR REPLACE FUNCTION get_user_by_email(user_email TEXT)
RETURNS TABLE (
    user_id UUID,
    email TEXT,
    full_name TEXT,
    company_name TEXT,
    plan TEXT,
    created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        c.user_id,
        c.email,
        c.full_name,
        c.company_name,
        c.plan,
        c.created_at
    FROM public.customers c
    WHERE c.email = user_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_user_channels_by_email(user_email TEXT)
RETURNS TABLE (
    channel_id TEXT,
    channel_name TEXT,
    channel_url TEXT,
    active_status BOOLEAN,
    monitoring_enabled BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        yc.channel_id,
        yc.channel_name,
        yc.channel_url,
        yc.active_status,
        yc.monitoring_enabled
    FROM public.youtube_channels yc
    JOIN public.customers c ON yc.user_id = c.user_id
    WHERE c.email = user_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 22: Final verification
SELECT 
    'FINAL VERIFICATION' as step,
    (SELECT COUNT(*) FROM auth.users) as auth_users_count,
    (SELECT COUNT(*) FROM public.customers) as customers_count,
    (SELECT COUNT(*) FROM public.youtube_channels) as youtube_channels_count,
    (SELECT COUNT(*) FROM public.articles) as articles_count,
    (SELECT COUNT(*) FROM public.custom_instructions) as custom_instructions_count,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public') as total_tables;

-- Step 23: Show all users (if any exist)
SELECT 
    'ALL USERS' as step,
    u.email,
    u.created_at
FROM auth.users u
ORDER BY u.email;

-- Step 24: Show all customers (if any exist)
SELECT 
    'ALL CUSTOMERS' as step,
    c.email,
    c.full_name,
    c.company_name,
    c.plan,
    c.created_at
FROM public.customers c
ORDER BY c.email;
