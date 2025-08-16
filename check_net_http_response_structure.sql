-- Check the structure of net._http_response table
-- Run this in your Supabase SQL Editor

SELECT 
    column_name, 
    data_type,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns 
WHERE table_schema = 'net' 
  AND table_name = '_http_response' 
ORDER BY ordinal_position;

-- Also check if the table exists
SELECT EXISTS (
    SELECT 1 
    FROM information_schema.tables 
    WHERE table_schema = 'net' 
      AND table_name = '_http_response'
) as table_exists;

-- Check the net schema tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'net' 
ORDER BY table_name;
