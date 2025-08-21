-- Check what data we have in youtube_org_videos for the user
SELECT 
  id,
  video_id,
  status,
  metadata,
  created_at,
  last_processed_at,
  last_error_message,
  organization_id,
  created_by_user_id
FROM youtube_org_videos 
WHERE created_by_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
  AND status = 'pending'
LIMIT 5;

-- Check if we have any transcript data in youtube_transcript_master
SELECT 
  COUNT(*) as total_transcripts,
  COUNT(CASE WHEN transcript IS NOT NULL AND LENGTH(transcript) > 100 THEN 1 END) as transcripts_with_content
FROM youtube_transcript_master 
WHERE video_id IN (
  SELECT video_id 
  FROM youtube_org_videos 
  WHERE created_by_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
    AND status = 'pending'
);

-- Check sample transcript data
SELECT 
  video_id,
  transcript,
  LENGTH(transcript) as transcript_length,
  created_at
FROM youtube_transcript_master 
WHERE video_id IN (
  SELECT video_id 
  FROM youtube_org_videos 
  WHERE created_by_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
    AND status = 'pending'
)
LIMIT 3;

-- Check what metadata we have for videos
SELECT 
  video_id,
  metadata->>'title' as title,
  metadata->>'description' as description,
  metadata->>'channelTitle' as channel_title,
  metadata->>'viewCount' as view_count,
  metadata->>'publishedAt' as published_at,
  JSONB_TYPEOF(metadata) as metadata_type
FROM youtube_org_videos 
WHERE created_by_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
  AND status = 'pending'
LIMIT 5;
