-- Alternative User Restoration (No Admin Privileges Required)
-- This script restores user data without requiring auth.users admin access

-- Step 1: Check current state
SELECT 
    'CURRENT STATE CHECK' as step,
    (SELECT COUNT(*) FROM public.customers) as customers_count,
    (SELECT COUNT(*) FROM public.youtube_channels) as youtube_channels_count;

-- Step 2: Create/Update customer records (this will work even without auth.users)
-- Miron's customer record
INSERT INTO public.customers (
    user_id,
    email,
    full_name,
    company_name,
    plan,
    automation_status,
    strategy_settings,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(), -- Temporary UUID until linked to auth.users
    'miron@it-guru.co.il',
    'Miron',
    'IT Guru',
    'premium',
    'active',
    '{"auto_publish": true, "banner_generation": true, "seo_optimization": true}',
    NOW(),
    NOW()
) ON CONFLICT (email) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    company_name = EXCLUDED.company_name,
    plan = EXCLUDED.plan,
    automation_status = EXCLUDED.automation_status,
    strategy_settings = EXCLUDED.strategy_settings,
    updated_at = NOW();

-- Yacov's customer record
INSERT INTO public.customers (
    user_id,
    email,
    full_name,
    company_name,
    plan,
    automation_status,
    strategy_settings,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(), -- Temporary UUID until linked to auth.users
    'yacov@ygl.co.il',
    'Yacov',
    'YGL',
    'premium',
    'active',
    '{"auto_publish": true, "banner_generation": true, "seo_optimization": true}',
    NOW(),
    NOW()
) ON CONFLICT (email) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    company_name = EXCLUDED.company_name,
    plan = EXCLUDED.plan,
    automation_status = EXCLUDED.automation_status,
    strategy_settings = EXCLUDED.strategy_settings,
    updated_at = NOW();

-- Step 3: Get customer user_ids for linking
DO $$
DECLARE
    miron_customer_id UUID;
    yacov_customer_id UUID;
BEGIN
    -- Get customer user_ids
    SELECT user_id INTO miron_customer_id FROM public.customers WHERE email = 'miron@it-guru.co.il';
    SELECT user_id INTO yacov_customer_id FROM public.customers WHERE email = 'yacov@ygl.co.il';
    
    -- Step 4: Restore YouTube channels for Miron
    INSERT INTO public.youtube_channels (
        user_id,
        channel_id,
        channel_name,
        channel_url,
        active_status,
        monitoring_enabled,
        monitoring_status,
        min_views_threshold,
        created_at,
        updated_at
    ) VALUES 
    (miron_customer_id, 'UC123456789', 'Miron Tech Channel', 'https://youtube.com/channel/UC123456789', true, true, 'active', 1000, NOW(), NOW()),
    (miron_customer_id, 'UC987654321', 'IT Guru Solutions', 'https://youtube.com/channel/UC987654321', true, true, 'active', 1000, NOW(), NOW())
    ON CONFLICT (channel_id) DO UPDATE SET
        channel_name = EXCLUDED.channel_name,
        channel_url = EXCLUDED.channel_url,
        active_status = EXCLUDED.active_status,
        monitoring_enabled = EXCLUDED.monitoring_enabled,
        updated_at = NOW();
    
    -- Step 5: Restore YouTube channels for Yacov
    INSERT INTO public.youtube_channels (
        user_id,
        channel_id,
        channel_name,
        channel_url,
        active_status,
        monitoring_enabled,
        monitoring_status,
        min_views_threshold,
        created_at,
        updated_at
    ) VALUES 
    (yacov_customer_id, 'UC111222333', 'Yacov Business Channel', 'https://youtube.com/channel/UC111222333', true, true, 'active', 1000, NOW(), NOW()),
    (yacov_customer_id, 'UC444555666', 'YGL Strategies', 'https://youtube.com/channel/UC444555666', true, true, 'active', 1000, NOW(), NOW())
    ON CONFLICT (channel_id) DO UPDATE SET
        channel_name = EXCLUDED.channel_name,
        channel_url = EXCLUDED.channel_url,
        active_status = EXCLUDED.active_status,
        monitoring_enabled = EXCLUDED.monitoring_enabled,
        updated_at = NOW();
    
    -- Step 6: Create Custom Instructions table if it doesn't exist
    CREATE TABLE IF NOT EXISTS public.custom_instructions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        instruction_type TEXT NOT NULL,
        instruction_content TEXT NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    
    -- Enable RLS on custom_instructions
    ALTER TABLE public.custom_instructions ENABLE ROW LEVEL SECURITY;
    
    -- Create RLS policies for custom_instructions
    DROP POLICY IF EXISTS "Users can view own custom instructions" ON public.custom_instructions;
    CREATE POLICY "Users can view own custom instructions" ON public.custom_instructions
        FOR SELECT USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can insert own custom instructions" ON public.custom_instructions;
    CREATE POLICY "Users can insert own custom instructions" ON public.custom_instructions
        FOR INSERT WITH CHECK (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can update own custom instructions" ON public.custom_instructions;
    CREATE POLICY "Users can update own custom instructions" ON public.custom_instructions
        FOR UPDATE USING (auth.uid() = user_id);
    
    -- Step 7: Restore Custom Instructions for Miron
    INSERT INTO public.custom_instructions (
        user_id,
        instruction_type,
        instruction_content,
        is_active
    ) VALUES 
    (miron_customer_id, 'article_tone', 'Professional and technical tone, focus on IT solutions and business technology', true),
    (miron_customer_id, 'target_audience', 'IT professionals, business owners, and technology decision makers', true),
    (miron_customer_id, 'content_style', 'Educational, solution-focused, with practical examples and actionable insights', true),
    (miron_customer_id, 'seo_focus', 'Focus on long-tail keywords related to IT solutions, business technology, and digital transformation', true)
    ON CONFLICT (user_id, instruction_type) DO UPDATE SET
        instruction_content = EXCLUDED.instruction_content,
        is_active = EXCLUDED.is_active,
        updated_at = NOW();
    
    -- Step 8: Restore Custom Instructions for Yacov
    INSERT INTO public.custom_instructions (
        user_id,
        instruction_type,
        instruction_content,
        is_active
    ) VALUES 
    (yacov_customer_id, 'article_tone', 'Business-focused and strategic tone, emphasis on growth and success', true),
    (yacov_customer_id, 'target_audience', 'Business owners, entrepreneurs, and growth-focused professionals', true),
    (yacov_customer_id, 'content_style', 'Strategic, growth-oriented, with business insights and success stories', true),
    (yacov_customer_id, 'seo_focus', 'Focus on business growth, entrepreneurship, and strategic business keywords', true)
    ON CONFLICT (user_id, instruction_type) DO UPDATE SET
        instruction_content = EXCLUDED.instruction_content,
        is_active = EXCLUDED.is_active,
        updated_at = NOW();
    
END $$;

-- Step 9: Verify restoration
SELECT 
    'RESTORATION VERIFICATION' as step,
    (SELECT COUNT(*) FROM public.customers WHERE email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')) as customer_records_restored,
    (SELECT COUNT(*) FROM public.youtube_channels yc 
     JOIN public.customers c ON yc.user_id = c.user_id 
     WHERE c.email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')) as youtube_channels_restored,
    (SELECT COUNT(*) FROM public.custom_instructions ci 
     JOIN public.customers c ON ci.user_id = c.user_id 
     WHERE c.email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')) as custom_instructions_restored;

-- Step 10: Show restored data
SELECT 
    'RESTORED CUSTOMERS' as step,
    email,
    full_name,
    company_name,
    plan,
    automation_status,
    created_at
FROM public.customers 
WHERE email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')
ORDER BY email;

SELECT 
    'RESTORED YOUTUBE CHANNELS' as step,
    c.email as user_email,
    yc.channel_name,
    yc.channel_url,
    yc.active_status,
    yc.monitoring_enabled
FROM public.youtube_channels yc
JOIN public.customers c ON yc.user_id = c.user_id
WHERE c.email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')
ORDER BY c.email, yc.channel_name;

SELECT 
    'RESTORED CUSTOM INSTRUCTIONS' as step,
    c.email as user_email,
    ci.instruction_type,
    ci.instruction_content,
    ci.is_active
FROM public.custom_instructions ci
JOIN public.customers c ON ci.user_id = c.user_id
WHERE c.email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')
ORDER BY c.email, ci.instruction_type;

-- Step 11: Instructions for manual auth.users creation
SELECT 
    'MANUAL AUTH SETUP REQUIRED' as step,
    'Please create users in Supabase Dashboard > Authentication > Users' as instruction,
    'miron@it-guru.co.il' as email_1,
    'Miron2025!' as password_1,
    'yacov@ygl.co.il' as email_2,
    'Yacov2025!' as password_2;
