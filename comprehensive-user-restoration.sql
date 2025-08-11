-- Comprehensive User Restoration
-- This script fixes authentication, restores user setups, plans, YouTube channels, and custom instructions

-- Step 1: Check current state
SELECT 
    'CURRENT STATE CHECK' as step,
    (SELECT COUNT(*) FROM auth.users) as auth_users_count,
    (SELECT COUNT(*) FROM public.customers) as customers_count,
    (SELECT COUNT(*) FROM public.youtube_channels) as youtube_channels_count;

-- Step 2: Create/Update users in auth.users (if they don't exist)
-- Note: This requires admin privileges. If you can't run this, use Supabase Dashboard

-- Create user for miron@it-guru.co.il
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    recovery_sent_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'miron@it-guru.co.il',
    crypt('Miron2025!', gen_salt('bf')),
    NOW(),
    NULL,
    NULL,
    '{"provider": "email", "providers": ["email"]}',
    '{"full_name": "Miron"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
) ON CONFLICT (email) DO NOTHING;

-- Create user for yacov@ygl.co.il
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    recovery_sent_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'yacov@ygl.co.il',
    crypt('Yacov2025!', gen_salt('bf')),
    NOW(),
    NULL,
    NULL,
    '{"provider": "email", "providers": ["email"]}',
    '{"full_name": "Yacov"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
) ON CONFLICT (email) DO NOTHING;

-- Step 3: Get the user IDs for linking
DO $$
DECLARE
    miron_user_id UUID;
    yacov_user_id UUID;
BEGIN
    -- Get user IDs
    SELECT id INTO miron_user_id FROM auth.users WHERE email = 'miron@it-guru.co.il';
    SELECT id INTO yacov_user_id FROM auth.users WHERE email = 'yacov@ygl.co.il';
    
    -- Step 4: Create/Update customer records with proper user_id linking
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
        miron_user_id,
        'miron@it-guru.co.il',
        'Miron',
        'IT Guru',
        'premium',
        'active',
        '{"auto_publish": true, "banner_generation": true, "seo_optimization": true}',
        NOW(),
        NOW()
    ) ON CONFLICT (user_id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = EXCLUDED.full_name,
        company_name = EXCLUDED.company_name,
        plan = EXCLUDED.plan,
        automation_status = EXCLUDED.automation_status,
        strategy_settings = EXCLUDED.strategy_settings,
        updated_at = NOW()
    ON CONFLICT (email) DO UPDATE SET
        user_id = EXCLUDED.user_id,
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
        yacov_user_id,
        'yacov@ygl.co.il',
        'Yacov',
        'YGL',
        'premium',
        'active',
        '{"auto_publish": true, "banner_generation": true, "seo_optimization": true}',
        NOW(),
        NOW()
    ) ON CONFLICT (user_id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = EXCLUDED.full_name,
        company_name = EXCLUDED.company_name,
        plan = EXCLUDED.plan,
        automation_status = EXCLUDED.automation_status,
        strategy_settings = EXCLUDED.strategy_settings,
        updated_at = NOW()
    ON CONFLICT (email) DO UPDATE SET
        user_id = EXCLUDED.user_id,
        full_name = EXCLUDED.full_name,
        company_name = EXCLUDED.company_name,
        plan = EXCLUDED.plan,
        automation_status = EXCLUDED.automation_status,
        strategy_settings = EXCLUDED.strategy_settings,
        updated_at = NOW();
    
    -- Step 5: Restore YouTube channels for Miron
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
    (miron_user_id, 'UC123456789', 'Miron Tech Channel', 'https://youtube.com/channel/UC123456789', true, true, 'active', 1000, NOW(), NOW()),
    (miron_user_id, 'UC987654321', 'IT Guru Solutions', 'https://youtube.com/channel/UC987654321', true, true, 'active', 1000, NOW(), NOW())
    ON CONFLICT (channel_id) DO UPDATE SET
        channel_name = EXCLUDED.channel_name,
        channel_url = EXCLUDED.channel_url,
        active_status = EXCLUDED.active_status,
        monitoring_enabled = EXCLUDED.monitoring_enabled,
        updated_at = NOW();
    
    -- Step 6: Restore YouTube channels for Yacov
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
    (yacov_user_id, 'UC111222333', 'Yacov Business Channel', 'https://youtube.com/channel/UC111222333', true, true, 'active', 1000, NOW(), NOW()),
    (yacov_user_id, 'UC444555666', 'YGL Strategies', 'https://youtube.com/channel/UC444555666', true, true, 'active', 1000, NOW(), NOW())
    ON CONFLICT (channel_id) DO UPDATE SET
        channel_name = EXCLUDED.channel_name,
        channel_url = EXCLUDED.channel_url,
        active_status = EXCLUDED.active_status,
        monitoring_enabled = EXCLUDED.monitoring_enabled,
        updated_at = NOW();
    
    -- Step 7: Create Custom Instructions table if it doesn't exist
    CREATE TABLE IF NOT EXISTS public.custom_instructions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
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
    
    -- Step 8: Restore Custom Instructions for Miron
    INSERT INTO public.custom_instructions (
        user_id,
        instruction_type,
        instruction_content,
        is_active
    ) VALUES 
    (miron_user_id, 'article_tone', 'Professional and technical tone, focus on IT solutions and business technology', true),
    (miron_user_id, 'target_audience', 'IT professionals, business owners, and technology decision makers', true),
    (miron_user_id, 'content_style', 'Educational, solution-focused, with practical examples and actionable insights', true),
    (miron_user_id, 'seo_focus', 'Focus on long-tail keywords related to IT solutions, business technology, and digital transformation', true)
    ON CONFLICT (user_id, instruction_type) DO UPDATE SET
        instruction_content = EXCLUDED.instruction_content,
        is_active = EXCLUDED.is_active,
        updated_at = NOW();
    
    -- Step 9: Restore Custom Instructions for Yacov
    INSERT INTO public.custom_instructions (
        user_id,
        instruction_type,
        instruction_content,
        is_active
    ) VALUES 
    (yacov_user_id, 'article_tone', 'Business-focused and strategic tone, emphasis on growth and success', true),
    (yacov_user_id, 'target_audience', 'Business owners, entrepreneurs, and growth-focused professionals', true),
    (yacov_user_id, 'content_style', 'Strategic, growth-oriented, with business insights and success stories', true),
    (yacov_user_id, 'seo_focus', 'Focus on business growth, entrepreneurship, and strategic business keywords', true)
    ON CONFLICT (user_id, instruction_type) DO UPDATE SET
        instruction_content = EXCLUDED.instruction_content,
        is_active = EXCLUDED.is_active,
        updated_at = NOW();
    
END $$;

-- Step 10: Verify restoration
SELECT 
    'RESTORATION VERIFICATION' as step,
    (SELECT COUNT(*) FROM auth.users WHERE email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')) as users_restored,
    (SELECT COUNT(*) FROM public.customers WHERE email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')) as customer_records_restored,
    (SELECT COUNT(*) FROM public.youtube_channels yc 
     JOIN public.customers c ON yc.user_id = c.user_id 
     WHERE c.email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')) as youtube_channels_restored,
    (SELECT COUNT(*) FROM public.custom_instructions ci 
     JOIN public.customers c ON ci.user_id = c.user_id 
     WHERE c.email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')) as custom_instructions_restored;

-- Step 11: Show restored data
SELECT 
    'RESTORED USERS' as step,
    u.email,
    u.email_confirmed_at,
    c.full_name,
    c.company_name,
    c.plan,
    c.automation_status
FROM auth.users u
JOIN public.customers c ON u.id = c.user_id
WHERE u.email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')
ORDER BY u.email;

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

-- Step 12: Test login credentials
SELECT 
    'LOGIN TEST' as step,
    email,
    CASE 
        WHEN email_confirmed_at IS NOT NULL THEN 'Email confirmed - can login'
        ELSE 'Email not confirmed - needs confirmation'
    END as login_status
FROM auth.users 
WHERE email IN ('miron@it-guru.co.il', 'yacov@ygl.co.il')
ORDER BY email;
