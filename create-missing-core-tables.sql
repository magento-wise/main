-- Create missing core tables for the application
-- This fixes the 406 Not Acceptable errors

-- 1. Create customers table
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    email TEXT,
    strategy_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create RLS policies for customers
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Users can view their own customer data
DROP POLICY IF EXISTS "Users can view their own customer data" ON public.customers;
CREATE POLICY "Users can view their own customer data" ON public.customers
    FOR SELECT USING (auth.uid() = user_id);

-- Users can update their own customer data
DROP POLICY IF EXISTS "Users can update their own customer data" ON public.customers;
CREATE POLICY "Users can update their own customer data" ON public.customers
    FOR UPDATE USING (auth.uid() = user_id);

-- Users can insert their own customer data
DROP POLICY IF EXISTS "Users can insert their own customer data" ON public.customers;
CREATE POLICY "Users can insert their own customer data" ON public.customers
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 3. Create indexes
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON public.customers(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers(email);

-- 4. Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_customers_updated_at ON public.customers;
CREATE TRIGGER update_customers_updated_at
    BEFORE UPDATE ON public.customers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 5. Insert a default customer record for the existing user if needed
INSERT INTO public.customers (user_id, full_name, email, strategy_settings)
SELECT 
    '65517b9b-945c-4a94-8f99-e6bc2f57f511'::UUID,
    'Default User',
    'yacov@ygl.co.il',
    '{}'::jsonb
WHERE NOT EXISTS (
    SELECT 1 FROM public.customers WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::UUID
);

-- 6. Create youtube_channels table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.youtube_channels (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    channel_id TEXT UNIQUE NOT NULL,
    channel_name TEXT,
    channel_url TEXT,
    subscriber_count INTEGER DEFAULT 0,
    video_count INTEGER DEFAULT 0,
    avatar_url TEXT,
    active_status BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Create RLS policies for youtube_channels
ALTER TABLE public.youtube_channels ENABLE ROW LEVEL SECURITY;

-- Users can view their own channels
DROP POLICY IF EXISTS "Users can view their own channels" ON public.youtube_channels;
CREATE POLICY "Users can view their own channels" ON public.youtube_channels
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own channels
DROP POLICY IF EXISTS "Users can insert their own channels" ON public.youtube_channels;
CREATE POLICY "Users can insert their own channels" ON public.youtube_channels
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own channels
DROP POLICY IF EXISTS "Users can update their own channels" ON public.youtube_channels;
CREATE POLICY "Users can update their own channels" ON public.youtube_channels
    FOR UPDATE USING (auth.uid() = user_id);

-- 8. Create indexes for youtube_channels
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON public.youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_channel_id ON public.youtube_channels(channel_id);

-- 9. Create trigger for youtube_channels updated_at
DROP TRIGGER IF EXISTS update_youtube_channels_updated_at ON public.youtube_channels;
CREATE TRIGGER update_youtube_channels_updated_at
    BEFORE UPDATE ON public.youtube_channels
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 10. Create youtube_api_keys table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.youtube_api_keys (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    api_key TEXT UNIQUE NOT NULL,
    status TEXT DEFAULT 'active',
    daily_quota_used INTEGER DEFAULT 0,
    daily_quota_limit INTEGER DEFAULT 10000,
    error_count INTEGER DEFAULT 0,
    last_used TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Create RLS policies for youtube_api_keys (admin only)
ALTER TABLE public.youtube_api_keys ENABLE ROW LEVEL SECURITY;

-- Only allow service role to access API keys
DROP POLICY IF EXISTS "Service role can manage API keys" ON public.youtube_api_keys;
CREATE POLICY "Service role can manage API keys" ON public.youtube_api_keys
    FOR ALL USING (auth.role() = 'service_role');

-- 12. Create indexes for youtube_api_keys
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_status ON public.youtube_api_keys(status);
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_created_at ON public.youtube_api_keys(created_at);

-- 13. Create trigger for youtube_api_keys updated_at
DROP TRIGGER IF EXISTS update_youtube_api_keys_updated_at ON public.youtube_api_keys;
CREATE TRIGGER update_youtube_api_keys_updated_at
    BEFORE UPDATE ON public.youtube_api_keys
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 14. Insert some default API keys if none exist
INSERT INTO public.youtube_api_keys (api_key, status, daily_quota_limit)
SELECT 
    'AIzaSyB_placeholder_key_1',
    'active',
    10000
WHERE NOT EXISTS (SELECT 1 FROM public.youtube_api_keys LIMIT 1);

-- 15. Create user_organizations table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.user_organizations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL,
    is_active BOOLEAN DEFAULT false,
    role TEXT DEFAULT 'member',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 16. Create RLS policies for user_organizations
ALTER TABLE public.user_organizations ENABLE ROW LEVEL SECURITY;

-- Users can view their own organization memberships
DROP POLICY IF EXISTS "Users can view their own organization memberships" ON public.user_organizations;
CREATE POLICY "Users can view their own organization memberships" ON public.user_organizations
    FOR SELECT USING (auth.uid() = user_id);

-- 17. Create indexes for user_organizations
CREATE INDEX IF NOT EXISTS idx_user_organizations_user_id ON public.user_organizations(user_id);
CREATE INDEX IF NOT EXISTS idx_user_organizations_org_id ON public.user_organizations(organization_id);
CREATE INDEX IF NOT EXISTS idx_user_organizations_active ON public.user_organizations(is_active);

-- 18. Insert default organization membership for the user
INSERT INTO public.user_organizations (user_id, organization_id, is_active, role)
SELECT 
    '65517b9b-945c-4a94-8f99-e6bc2f57f511'::UUID,
    '543ee13b-2aee-46c0-bfde-c3ec127f6af0'::UUID,
    true,
    'owner'
WHERE NOT EXISTS (
    SELECT 1 FROM public.user_organizations 
    WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::UUID 
    AND organization_id = '543ee13b-2aee-46c0-bfde-c3ec127f6af0'::UUID
);

-- 19. Create trigger for user_organizations updated_at
DROP TRIGGER IF EXISTS update_user_organizations_updated_at ON public.user_organizations;
CREATE TRIGGER update_user_organizations_updated_at
    BEFORE UPDATE ON public.user_organizations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
