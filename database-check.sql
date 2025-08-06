-- Database State Check
-- Run this in Supabase SQL Editor

-- Check customers table
SELECT 
  COUNT(*) as total_customers,
  COUNT(user_id) as customers_with_user_id,
  COUNT(user_id) as customers_with_user_id
FROM customers;

-- Check youtube_channels table
SELECT 
  COUNT(*) as total_channels,
  COUNT(user_id) as channels_with_user_id,
  COUNT(user_id) as channels_with_user_id
FROM youtube_channels;

-- Sample data from youtube_channels
SELECT 
  id, 
  channel_name, 
  user_id, 
  user_id, 
  created_at
FROM youtube_channels 
ORDER BY created_at DESC 
LIMIT 5;

-- Check articles table
SELECT 
  COUNT(*) as total_articles,
  COUNT(user_id) as articles_with_user_id,
  COUNT(user_id) as articles_with_user_id
FROM articles;

-- Sample data from articles
SELECT 
  id, 
  title, 
  user_id, 
  user_id, 
  created_at
FROM articles 
ORDER BY created_at DESC 
LIMIT 5; 