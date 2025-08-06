-- Fix potential user_id mismatches in youtube_channels table
-- This migration checks and fixes any channels that might have incorrect user_id values

-- First, let's check the current state
DO $$ 
DECLARE
    total_channels INTEGER;
    channels_with_user_id INTEGER;
    channels_without_user_id INTEGER;
    channels_with_customer_id INTEGER;
BEGIN
    -- Count total channels
    SELECT COUNT(*) INTO total_channels FROM youtube_channels;
    
    -- Count channels with user_id
    SELECT COUNT(*) INTO channels_with_user_id FROM youtube_channels WHERE user_id IS NOT NULL;
    
    -- Count channels without user_id
    SELECT COUNT(*) INTO channels_without_user_id FROM youtube_channels WHERE user_id IS NULL;
    
    -- Count channels with customer_id (for reference)
    SELECT COUNT(*) INTO channels_with_customer_id FROM youtube_channels WHERE customer_id IS NOT NULL;
    
    RAISE NOTICE 'Channel Analysis:';
    RAISE NOTICE 'Total channels: %', total_channels;
    RAISE NOTICE 'Channels with user_id: %', channels_with_user_id;
    RAISE NOTICE 'Channels without user_id: %', channels_without_user_id;
    RAISE NOTICE 'Channels with customer_id: %', channels_with_customer_id;
END $$;

-- Check for channels that might have incorrect user_id values
-- This will help us identify any channels that need to be fixed
SELECT 
    yc.id,
    yc.channel_name,
    yc.user_id,
    yc.customer_id,
    c.user_id as customer_user_id
FROM youtube_channels yc
LEFT JOIN customers c ON yc.customer_id = c.id
WHERE yc.user_id IS NULL 
   OR yc.user_id != c.user_id
   OR (yc.customer_id IS NOT NULL AND c.user_id IS NULL);

-- Fix channels that have customer_id but no user_id
-- Update user_id based on the customer's user_id
UPDATE youtube_channels 
SET user_id = (
    SELECT c.user_id 
    FROM customers c 
    WHERE c.id = youtube_channels.customer_id
)
WHERE user_id IS NULL 
  AND customer_id IS NOT NULL
  AND EXISTS (
      SELECT 1 
      FROM customers c 
      WHERE c.id = youtube_channels.customer_id 
      AND c.user_id IS NOT NULL
  );

-- Verify the fix
DO $$ 
DECLARE
    fixed_channels INTEGER;
    remaining_null_user_id INTEGER;
BEGIN
    -- Count how many channels were fixed
    SELECT COUNT(*) INTO fixed_channels 
    FROM youtube_channels 
    WHERE user_id IS NOT NULL;
    
    -- Count remaining channels without user_id
    SELECT COUNT(*) INTO remaining_null_user_id 
    FROM youtube_channels 
    WHERE user_id IS NULL;
    
    RAISE NOTICE 'Fix Results:';
    RAISE NOTICE 'Channels with user_id after fix: %', fixed_channels;
    RAISE NOTICE 'Channels still without user_id: %', remaining_null_user_id;
END $$;

-- Final verification - show all channels with their user_id
SELECT 
    id,
    channel_name,
    user_id,
    customer_id,
    active_status
FROM youtube_channels 
ORDER BY created_at DESC 
LIMIT 10; 