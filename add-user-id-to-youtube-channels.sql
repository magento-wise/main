-- 🚀 ADD USER_ID TO YOUTUBE_CHANNELS TABLE
-- This migration adds user_id column and populates it from customer relationship
-- Run this in Supabase SQL Editor

-- Step 1: Add user_id column to youtube_channels table
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 2: Populate user_id from existing customer_id relationships
UPDATE youtube_channels 
SET user_id = (
  SELECT c.user_id 
  FROM customers c 
  WHERE c.id = youtube_channels.customer_id
)
WHERE user_id IS NULL;

-- Step 3: Add index for performance (user_id will be queried frequently)
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON youtube_channels(user_id);

-- Step 4: Add index for user_id + active_status (common query pattern)
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_active ON youtube_channels(user_id, active_status);

-- Step 5: Update RLS policies to support user_id queries
DROP POLICY IF EXISTS "Users can view their own channels" ON youtube_channels;
CREATE POLICY "Users can view their own channels" ON youtube_channels
  FOR SELECT USING (user_id = auth.uid() OR customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users can insert their own channels" ON youtube_channels;
CREATE POLICY "Users can insert their own channels" ON youtube_channels
  FOR INSERT WITH CHECK (user_id = auth.uid() OR customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users can update their own channels" ON youtube_channels;
CREATE POLICY "Users can update their own channels" ON youtube_channels
  FOR UPDATE USING (user_id = auth.uid() OR customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users can delete their own channels" ON youtube_channels;
CREATE POLICY "Users can delete their own channels" ON youtube_channels
  FOR DELETE USING (user_id = auth.uid() OR customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

-- Step 6: Verification queries
SELECT 
    '✅ MIGRATION VERIFICATION' as check_type,
    COUNT(*) as total_channels,
    COUNT(*) FILTER (WHERE user_id IS NOT NULL) as channels_with_user_id,
    COUNT(*) FILTER (WHERE customer_id IS NOT NULL) as channels_with_customer_id,
    COUNT(*) FILTER (WHERE user_id IS NOT NULL AND customer_id IS NOT NULL) as channels_with_both
FROM youtube_channels;

-- Step 7: Show sample data to verify
SELECT 
    '📊 SAMPLE CHANNELS AFTER MIGRATION' as check_type,
    id,
    channel_name,
    customer_id,
    user_id,
    active_status,
    created_at
FROM youtube_channels
ORDER BY created_at DESC
LIMIT 3;

-- Step 8: Test query with user_id (this should now work)
SELECT 
    '🧪 TEST USER_ID QUERY' as check_type,
    COUNT(*) as user_channels
FROM youtube_channels 
WHERE user_id = auth.uid();

-- Step 9: Add comment for documentation
COMMENT ON COLUMN youtube_channels.user_id IS 'Direct user reference - preferred over customer_id for queries';

-- Step 10: Success message
SELECT 
    '🎉 MIGRATION COMPLETE' as status,
    'youtube_channels now supports both customer_id and user_id' as message,
    'Use user_id for new queries, customer_id maintained for compatibility' as recommendation;