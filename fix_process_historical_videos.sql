-- Fix the process-historical-videos Edge Function issue
-- The problem is that actualUserId might be null when customer.user_id is not set

-- First, let's check the customers table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'customers' 
AND column_name IN ('user_id', 'id');

-- Check if there are customers without user_id
SELECT 
  id,
  user_id,
  name,
  created_at
FROM customers 
WHERE user_id IS NULL;

-- Update customers table to ensure user_id is properly set
-- This is a safety measure to ensure all customers have a user_id
UPDATE customers 
SET user_id = (
  SELECT user_id 
  FROM auth.users 
  WHERE id = customers.user_id 
  LIMIT 1
)
WHERE user_id IS NULL 
AND EXISTS (
  SELECT 1 
  FROM auth.users 
  WHERE id = customers.user_id
);

-- Also check the youtube_channels table to ensure customer_id is properly linked
SELECT 
  yc.channel_id,
  yc.channel_name,
  yc.customer_id,
  c.user_id,
  c.name as customer_name
FROM youtube_channels yc
LEFT JOIN customers c ON yc.customer_id = c.id
WHERE c.user_id IS NULL;

-- Fix any youtube_channels that have invalid customer_id references
UPDATE youtube_channels 
SET customer_id = (
  SELECT c.id 
  FROM customers c 
  WHERE c.user_id = youtube_channels.user_id 
  LIMIT 1
)
WHERE customer_id IS NULL 
AND user_id IS NOT NULL;

-- Verify the fix
SELECT 
  yc.channel_id,
  yc.channel_name,
  yc.customer_id,
  c.user_id,
  c.name as customer_name
FROM youtube_channels yc
LEFT JOIN customers c ON yc.customer_id = c.id
WHERE yc.channel_name = 'Marcin AI'; 