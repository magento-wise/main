-- Check for and remove ALL triggers that could cause conflicts with article_previews

-- First, let's see what triggers exist
SELECT 
  trigger_name,
  event_object_table,
  action_timing,
  event_manipulation
FROM information_schema.triggers 
WHERE event_object_table IN ('article_previews', 'articles')
  AND trigger_schema = 'public';