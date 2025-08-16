-- Check the structure of the videos table
-- Run this in your Supabase SQL Editor

SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'videos' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Also check what data exists in videos table
SELECT 
  COUNT(*) as total_videos,
  COUNT(transcript) as videos_with_transcript,
  COUNT(title) as videos_with_title
FROM videos;

-- Check sample data
SELECT 
  video_id,
  title,
  transcript IS NOT NULL as has_transcript,
  LENGTH(COALESCE(transcript, '')) as transcript_length
FROM videos 
LIMIT 5;
