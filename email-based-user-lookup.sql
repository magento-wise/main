-- Email-Based User Lookup and Management
-- This script shows how to use email as the main user identifier

-- Step 1: Function to get user by email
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

-- Step 2: Function to get user's YouTube channels by email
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

-- Step 3: Function to get user's articles by email
CREATE OR REPLACE FUNCTION get_user_articles_by_email(user_email TEXT)
RETURNS TABLE (
    article_id UUID,
    title TEXT,
    status TEXT,
    created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        a.id,
        a.title,
        a.status,
        a.created_at
    FROM public.articles a
    JOIN public.customers c ON a.user_id = c.user_id
    WHERE c.email = user_email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 4: Function to create user setup by email
CREATE OR REPLACE FUNCTION create_user_setup_by_email(
    user_email TEXT,
    user_full_name TEXT DEFAULT NULL,
    user_company TEXT DEFAULT NULL,
    user_plan TEXT DEFAULT 'free'
)
RETURNS UUID AS $$
DECLARE
    new_user_id UUID;
    existing_user_id UUID;
BEGIN
    -- Check if user already exists
    SELECT user_id INTO existing_user_id 
    FROM public.customers 
    WHERE email = user_email;
    
    IF existing_user_id IS NOT NULL THEN
        -- User exists, update their information
        UPDATE public.customers 
        SET 
            full_name = COALESCE(user_full_name, full_name),
            company_name = COALESCE(user_company, company_name),
            plan = COALESCE(user_plan, plan),
            updated_at = NOW()
        WHERE email = user_email;
        
        RETURN existing_user_id;
    ELSE
        -- Create new user in auth.users (requires admin privileges)
        -- For now, we'll create a customer record that can be linked later
        INSERT INTO public.customers (
            user_id,
            email,
            full_name,
            company_name,
            plan,
            created_at,
            updated_at
        ) VALUES (
            gen_random_uuid(), -- Temporary UUID until linked to auth.users
            user_email,
            COALESCE(user_full_name, split_part(user_email, '@', 1)),
            user_company,
            user_plan,
            NOW(),
            NOW()
        ) RETURNING user_id INTO new_user_id;
        
        RETURN new_user_id;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 5: Function to add YouTube channel by email
CREATE OR REPLACE FUNCTION add_youtube_channel_by_email(
    user_email TEXT,
    channel_id TEXT,
    channel_name TEXT,
    channel_url TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
    user_uuid UUID;
BEGIN
    -- Get user UUID by email
    SELECT user_id INTO user_uuid 
    FROM public.customers 
    WHERE email = user_email;
    
    IF user_uuid IS NULL THEN
        RAISE EXCEPTION 'User with email % not found', user_email;
    END IF;
    
    -- Add YouTube channel
    INSERT INTO public.youtube_channels (
        user_id,
        channel_id,
        channel_name,
        channel_url,
        created_at,
        updated_at
    ) VALUES (
        user_uuid,
        channel_id,
        channel_name,
        channel_url,
        NOW(),
        NOW()
    ) ON CONFLICT (channel_id) DO UPDATE SET
        channel_name = EXCLUDED.channel_name,
        channel_url = EXCLUDED.channel_url,
        updated_at = NOW();
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 6: Example usage queries
-- Get user info by email
SELECT * FROM get_user_by_email('miron@it-guru.co.il');

-- Get user's YouTube channels by email
SELECT * FROM get_user_channels_by_email('miron@it-guru.co.il');

-- Get user's articles by email
SELECT * FROM get_user_articles_by_email('miron@it-guru.co.il');

-- Create user setup by email
SELECT create_user_setup_by_email(
    'newuser@example.com',
    'New User',
    'Example Company',
    'premium'
);

-- Add YouTube channel by email
SELECT add_youtube_channel_by_email(
    'miron@it-guru.co.il',
    'UC123456789',
    'My Channel',
    'https://youtube.com/channel/UC123456789'
);

-- Step 7: View all users with their email as main identifier
SELECT 
    'ALL USERS BY EMAIL' as step,
    c.email as main_identifier,
    c.full_name,
    c.company_name,
    c.plan,
    c.created_at,
    (SELECT COUNT(*) FROM youtube_channels yc WHERE yc.user_id = c.user_id) as channel_count,
    (SELECT COUNT(*) FROM articles a WHERE a.user_id = c.user_id) as article_count
FROM public.customers c
ORDER BY c.email;
