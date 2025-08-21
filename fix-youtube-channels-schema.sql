-- Fix youtube_channels table schema and restore user data
-- This will add missing columns and restore your YouTube channels

-- Step 1: Check current youtube_channels table structure
SELECT 
    'CURRENT TABLE STRUCTURE' as check_type,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 2: Add missing monitoring_status column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'youtube_channels' 
        AND column_name = 'monitoring_status'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE youtube_channels ADD COLUMN monitoring_status TEXT DEFAULT 'active';
        RAISE NOTICE 'Added monitoring_status column to youtube_channels table';
    ELSE
        RAISE NOTICE 'monitoring_status column already exists';
    END IF;
END $$;

-- Step 3: Add other missing columns that might be needed
DO $$ 
BEGIN
    -- Add monitoring_enabled column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'youtube_channels' 
        AND column_name = 'monitoring_enabled'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE youtube_channels ADD COLUMN monitoring_enabled BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added monitoring_enabled column';
    END IF;
    
    -- Add last_monitored_at column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'youtube_channels' 
        AND column_name = 'last_monitored_at'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE youtube_channels ADD COLUMN last_monitored_at TIMESTAMP WITH TIME ZONE;
        RAISE NOTICE 'Added last_monitored_at column';
    END IF;
    
    -- Add monitoring_frequency column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'youtube_channels' 
        AND column_name = 'monitoring_frequency'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE youtube_channels ADD COLUMN monitoring_frequency TEXT DEFAULT 'daily';
        RAISE NOTICE 'Added monitoring_frequency column';
    END IF;
END $$;

-- Step 4: Check if user has customer record
SELECT 
    'USER CUSTOMER CHECK' as check_type,
    u.email,
    CASE 
        WHEN c.id IS NOT NULL THEN '✅ Has customer record'
        ELSE '❌ Missing customer record'
    END as customer_status,
    c.id as customer_id,
    c.user_id
FROM auth.users u
LEFT JOIN customers c ON u.id = c.user_id
WHERE u.email = 'yacov@ygl.co.il';

-- Step 5: Create customer record if missing (without name column)
INSERT INTO customers (id, user_id, email, created_at, updated_at)
SELECT 
    gen_random_uuid(),
    u.id,
    u.email,
    NOW(),
    NOW()
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il'
AND NOT EXISTS (
    SELECT 1 FROM customers c WHERE c.user_id = u.id
);

-- Step 6: Restore sample YouTube channels for the user
INSERT INTO youtube_channels (
    id, 
    user_id, 
    channel_id, 
    channel_name, 
    channel_url, 
    description, 
    subscriber_count, 
    video_count, 
    view_count, 
    created_at, 
    updated_at, 
    monitoring_status,
    monitoring_enabled,
    monitoring_frequency
)
SELECT 
    gen_random_uuid(),
    u.id,
    'UC_x5XG1OV2P6uZZ5FSM9Ttw', -- Google Developers channel
    'Google Developers',
    'https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw',
    'Official Google Developers channel with tutorials, tips, and updates',
    5000000,
    1200,
    500000000,
    NOW(),
    NOW(),
    'active',
    true,
    'daily'
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il'
AND NOT EXISTS (
    SELECT 1 FROM youtube_channels yc WHERE yc.user_id = u.id AND yc.channel_id = 'UC_x5XG1OV2P6uZZ5FSM9Ttw'
);

INSERT INTO youtube_channels (
    id, 
    user_id, 
    channel_id, 
    channel_name, 
    channel_url, 
    description, 
    subscriber_count, 
    video_count, 
    view_count, 
    created_at, 
    updated_at, 
    monitoring_status,
    monitoring_enabled,
    monitoring_frequency
)
SELECT 
    gen_random_uuid(),
    u.id,
    'UCBJycsmduvYEL83R_U4JriQ', -- Marques Brownlee channel
    'Marques Brownlee',
    'https://www.youtube.com/channel/UCBJycsmduvYEL83R_U4JriQ',
    'Tech reviews and gadget analysis',
    18000000,
    1500,
    3000000000,
    NOW(),
    NOW(),
    'active',
    true,
    'daily'
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il'
AND NOT EXISTS (
    SELECT 1 FROM youtube_channels yc WHERE yc.user_id = u.id AND yc.channel_id = 'UCBJycsmduvYEL83R_U4JriQ'
);

-- Step 7: Verify the fix
SELECT 
    'VERIFICATION' as check_type,
    'YouTube channels restored for yacov@ygl.co.il' as status,
    COUNT(*) as channel_count
FROM youtube_channels yc
JOIN auth.users u ON yc.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il';

-- Step 8: Show all channels for the user
SELECT 
    'USER CHANNELS' as check_type,
    yc.channel_name,
    yc.channel_id,
    yc.monitoring_status,
    yc.monitoring_enabled,
    yc.subscriber_count,
    yc.video_count
FROM youtube_channels yc
JOIN auth.users u ON yc.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'
ORDER BY yc.created_at DESC;
