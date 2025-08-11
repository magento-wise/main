-- Restore User Data for Existing User
-- This script restores data for yacov@ygl.co.il who exists in auth.users

-- Step 1: Get the user ID for yacov@ygl.co.il
DO $$
DECLARE
    yacov_user_id UUID;
BEGIN
    -- Get user ID
    SELECT id INTO yacov_user_id FROM auth.users WHERE email = 'yacov@ygl.co.il';
    
    IF yacov_user_id IS NOT NULL THEN
        -- Step 2: Create customer record for Yacov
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
        
        -- Step 3: Restore YouTube channels for Yacov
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
        
        -- Step 4: Restore Custom Instructions for Yacov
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
        
        RAISE NOTICE 'User data restored for yacov@ygl.co.il with user_id: %', yacov_user_id;
    ELSE
        RAISE NOTICE 'User yacov@ygl.co.il not found in auth.users';
    END IF;
END $$;

-- Step 5: Verify restoration
SELECT 
    'RESTORATION VERIFICATION' as step,
    (SELECT COUNT(*) FROM auth.users WHERE email = 'yacov@ygl.co.il') as user_exists,
    (SELECT COUNT(*) FROM public.customers WHERE email = 'yacov@ygl.co.il') as customer_record_exists,
    (SELECT COUNT(*) FROM public.youtube_channels yc 
     JOIN public.customers c ON yc.user_id = c.user_id 
     WHERE c.email = 'yacov@ygl.co.il') as youtube_channels_count,
    (SELECT COUNT(*) FROM public.custom_instructions ci 
     JOIN public.customers c ON ci.user_id = c.user_id 
     WHERE c.email = 'yacov@ygl.co.il') as custom_instructions_count;

-- Step 6: Show restored data
SELECT 
    'RESTORED USER DATA' as step,
    u.email,
    c.full_name,
    c.company_name,
    c.plan,
    c.automation_status
FROM auth.users u
JOIN public.customers c ON u.id = c.user_id
WHERE u.email = 'yacov@ygl.co.il';

SELECT 
    'RESTORED YOUTUBE CHANNELS' as step,
    c.email as user_email,
    yc.channel_name,
    yc.channel_url,
    yc.active_status,
    yc.monitoring_enabled
FROM public.youtube_channels yc
JOIN public.customers c ON yc.user_id = c.user_id
WHERE c.email = 'yacov@ygl.co.il'
ORDER BY yc.channel_name;

SELECT 
    'RESTORED CUSTOM INSTRUCTIONS' as step,
    c.email as user_email,
    ci.instruction_type,
    ci.instruction_content,
    ci.is_active
FROM public.custom_instructions ci
JOIN public.customers c ON ci.user_id = c.user_id
WHERE c.email = 'yacov@ygl.co.il'
ORDER BY ci.instruction_type;
