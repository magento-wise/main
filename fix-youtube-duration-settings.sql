-- Fix the missing youtube_duration_settings table that's causing 406 errors

-- 1. Create the youtube_duration_settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS youtube_duration_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  min_duration_seconds INTEGER DEFAULT 60,
  max_duration_seconds INTEGER DEFAULT 3600,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Add RLS policies for the table
ALTER TABLE youtube_duration_settings ENABLE ROW LEVEL SECURITY;

-- Policy for users to see their own settings
CREATE POLICY IF NOT EXISTS "Users can view their own duration settings" ON youtube_duration_settings
  FOR SELECT USING (
    auth.uid() = user_id OR 
    auth.uid() IN (
      SELECT user_id FROM customers WHERE id = customer_id
    )
  );

-- Policy for users to insert their own settings
CREATE POLICY IF NOT EXISTS "Users can insert their own duration settings" ON youtube_duration_settings
  FOR INSERT WITH CHECK (
    auth.uid() = user_id OR 
    auth.uid() IN (
      SELECT user_id FROM customers WHERE id = customer_id
    )
  );

-- Policy for users to update their own settings
CREATE POLICY IF NOT EXISTS "Users can update their own duration settings" ON youtube_duration_settings
  FOR UPDATE USING (
    auth.uid() = user_id OR 
    auth.uid() IN (
      SELECT user_id FROM customers WHERE id = customer_id
    )
  );

-- 3. Insert default settings for existing users
INSERT INTO youtube_duration_settings (user_id, customer_id, min_duration_seconds, max_duration_seconds)
SELECT 
  u.id as user_id,
  c.id as customer_id,
  60 as min_duration_seconds,
  3600 as max_duration_seconds
FROM auth.users u
LEFT JOIN customers c ON c.user_id = u.id
WHERE NOT EXISTS (
  SELECT 1 FROM youtube_duration_settings yds 
  WHERE yds.user_id = u.id OR yds.customer_id = c.id
);

-- 4. Check the results
SELECT 
  COUNT(*) as total_settings,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as user_settings,
  COUNT(CASE WHEN customer_id IS NOT NULL THEN 1 END) as customer_settings
FROM youtube_duration_settings;

-- 5. Show sample settings
SELECT 
  id,
  user_id,
  customer_id,
  min_duration_seconds,
  max_duration_seconds,
  created_at
FROM youtube_duration_settings
LIMIT 5;
