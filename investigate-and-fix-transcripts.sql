-- INVESTIGATION: Why are all transcripts placeholder text?

-- 1. Check total transcripts and their sources
SELECT 
    source,
    COUNT(*) as count,
    AVG(confidence) as avg_confidence,
    MIN(LENGTH(transcript)) as min_length,
    MAX(LENGTH(transcript)) as max_length,
    MIN(created_at) as first_created,
    MAX(created_at) as last_created
FROM youtube_transcript_master
GROUP BY source
ORDER BY count DESC;

-- 2. Check if we have ANY real transcripts (not placeholder)
SELECT COUNT(*) as real_transcripts
FROM youtube_transcript_master
WHERE transcript NOT LIKE '%temporary transcript%'
  AND transcript NOT LIKE '%Video content analysis completed%'
  AND LENGTH(transcript) > 200;

-- 3. Sample of actual transcript content
SELECT 
    video_id,
    source,
    confidence,
    LEFT(transcript, 100) as transcript_preview,
    created_at
FROM youtube_transcript_master
ORDER BY created_at DESC
LIMIT 10;

-- 4. Check process-historical-videos results
SELECT 
    video_id,
    source,
    confidence,
    LENGTH(transcript) as transcript_length,
    created_at
FROM youtube_transcript_master
WHERE source = 'metadata_extraction'
ORDER BY created_at DESC
LIMIT 10;

-- 5. Check if enhanced-transcript-extractor ever ran successfully
SELECT 
    video_id,
    source,
    confidence,
    LENGTH(transcript) as transcript_length,
    created_at
FROM youtube_transcript_master
WHERE source IN ('youtube_api', 'enhanced_transcript_extractor', 'ai_generated', 'third_party_api')
ORDER BY created_at DESC
LIMIT 10;

-- 6. Check article_previews status
SELECT 
    COUNT(*) as total_previews,
    COUNT(CASE WHEN status IS NULL THEN 1 END) as pending_previews,
    COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
    COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews
FROM article_previews;

-- 7. Check recent article preview creation attempts
SELECT 
    id,
    video_id,
    suggested_title,
    LEFT(summary, 100) as summary_preview,
    status,
    created_at,
    user_id
FROM article_previews
ORDER BY created_at DESC
LIMIT 10;

-- 8. Check if we have video metadata to work with
SELECT 
    COUNT(*) as videos_with_metadata
FROM youtube_org_videos
WHERE metadata IS NOT NULL
  AND metadata::text != '{}'
  AND metadata->>'title' IS NOT NULL
  AND metadata->>'description' IS NOT NULL;

-- 9. Sample videos that SHOULD have good transcripts
SELECT 
    yov.video_id,
    yov.metadata->>'title' as title,
    LEFT(yov.metadata->>'description', 100) as description_preview,
    ytm.source as transcript_source,
    ytm.confidence,
    LENGTH(ytm.transcript) as transcript_length
FROM youtube_org_videos yov
LEFT JOIN youtube_transcript_master ytm ON yov.video_id = ytm.video_id
WHERE yov.metadata->>'title' IS NOT NULL
  AND yov.metadata->>'description' IS NOT NULL
ORDER BY yov.created_at DESC
LIMIT 10;

-- 10. Check if YouTube API keys are active
SELECT 
    provider,
    status,
    created_at,
    daily_quota_used,
    daily_quota_limit
FROM platform_api_keys
WHERE provider = 'youtube'
ORDER BY created_at DESC;