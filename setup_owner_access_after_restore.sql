-- Setup Owner Access After Backup Restore
-- Run this in Supabase SQL Editor after restoring tables

-- =============================================================================
-- STEP 1: GRANT OWNER ACCESS TO YACOV@YGL.CO.IL
-- =============================================================================

-- Find the user ID for yacov@ygl.co.il
DO $$
DECLARE
    yacov_user_id UUID;
BEGIN
    -- Get the user ID for yacov@ygl.co.il
    SELECT id INTO yacov_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il';
    
    IF yacov_user_id IS NOT NULL THEN
        -- Insert or update owner config
        INSERT INTO public.owner_config (owner_user_id, global_settings)
        VALUES (yacov_user_id, '{"system_owner": true, "full_access": true}'::jsonb)
        ON CONFLICT (owner_user_id) 
        DO UPDATE SET 
            global_settings = EXCLUDED.global_settings,
            updated_at = NOW();
            
        RAISE NOTICE 'Owner access granted to yacov@ygl.co.il (user_id: %)', yacov_user_id;
    ELSE
        RAISE NOTICE 'User yacov@ygl.co.il not found in auth.users';
    END IF;
END $$;

-- =============================================================================
-- STEP 2: CREATE CUSTOMER RECORD FOR YACOV
-- =============================================================================

DO $$
DECLARE
    yacov_user_id UUID;
BEGIN
    -- Get the user ID for yacov@ygl.co.il
    SELECT id INTO yacov_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il';
    
    IF yacov_user_id IS NOT NULL THEN
        -- Create customer record if it doesn't exist
        INSERT INTO public.customers (user_id, email, name, strategy_settings)
        VALUES (
            yacov_user_id, 
            'yacov@ygl.co.il', 
            'Yacov', 
            '{"language": "he", "content_style": "professional", "target_audience": "business"}'::jsonb
        )
        ON CONFLICT (user_id) 
        DO UPDATE SET 
            email = EXCLUDED.email,
            name = EXCLUDED.name,
            strategy_settings = EXCLUDED.strategy_settings,
            updated_at = NOW();
            
        RAISE NOTICE 'Customer record created/updated for yacov@ygl.co.il';
    ELSE
        RAISE NOTICE 'User yacov@ygl.co.il not found - cannot create customer record';
    END IF;
END $$;

-- =============================================================================
-- STEP 3: ADD DEFAULT API KEYS (PLACEHOLDER)
-- =============================================================================

DO $$
DECLARE
    yacov_user_id UUID;
BEGIN
    -- Get the user ID for yacov@ygl.co.il
    SELECT id INTO yacov_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il';
    
    IF yacov_user_id IS NOT NULL THEN
        -- Add placeholder YouTube API key
        INSERT INTO public.youtube_api_keys (user_id, api_key, status)
        VALUES (yacov_user_id, 'YOUR_YOUTUBE_API_KEY_HERE', 'active')
        ON CONFLICT DO NOTHING;
        
        -- Add placeholder OpenAI API key
        INSERT INTO public.openai_api_keys (user_id, api_key, status)
        VALUES (yacov_user_id, 'YOUR_OPENAI_API_KEY_HERE', 'active')
        ON CONFLICT DO NOTHING;
        
        RAISE NOTICE 'Placeholder API keys added for yacov@ygl.co.il';
    END IF;
END $$;

-- =============================================================================
-- STEP 4: VERIFY SETUP
-- =============================================================================

-- Check owner config
SELECT 
    'Owner Config' as table_name,
    COUNT(*) as record_count
FROM public.owner_config
UNION ALL
SELECT 
    'Customers' as table_name,
    COUNT(*) as record_count
FROM public.customers
UNION ALL
SELECT 
    'YouTube API Keys' as table_name,
    COUNT(*) as record_count
FROM public.youtube_api_keys
UNION ALL
SELECT 
    'OpenAI API Keys' as table_name,
    COUNT(*) as record_count
FROM public.openai_api_keys;

-- Show owner details
SELECT 
    u.email,
    oc.owner_user_id,
    oc.global_settings
FROM public.owner_config oc
JOIN auth.users u ON oc.owner_user_id = u.id;
