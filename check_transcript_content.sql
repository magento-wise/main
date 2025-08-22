-- Check recent article previews for transcript quality
SELECT 
  id,
  video_title,
  substring(transcript, 1, 200) as transcript_preview,
  length(transcript) as transcript_length,
  created_at,
  CASE 
    WHEN transcript LIKE '%Welcome back to our channel%' THEN 'MOCK_DATA'
    WHEN transcript LIKE '%Video Title:%' THEN 'METADATA_BASED'
    WHEN transcript LIKE '%[FALLBACK]%' THEN 'FALLBACK_CONTENT'
    WHEN length(transcript) > 500 AND transcript NOT LIKE '%Welcome back%' THEN 'REAL_TRANSCRIPT'
    ELSE 'OTHER'
  END as transcript_type
FROM article_previews 
WHERE created_at > NOW() - INTERVAL '7 days'
ORDER BY created_at DESC 
LIMIT 10;
