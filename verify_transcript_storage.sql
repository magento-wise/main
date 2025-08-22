-- Verify Historical Processing Transcript Storage
-- Run this in Supabase SQL Editor to check if transcripts were stored correctly

-- 1. Check most recent transcripts (should include the one just processed)
SELECT 
    'RECENT TRANSCRIPTS' as check_type,
    video_id,
    source,
    confidence,
    LENGTH(transcript) as transcript_length,
    created_at,
    updated_at,
    CASE 
        WHEN created_at > NOW() - INTERVAL '1 hour' THEN '🆕 NEW'
        WHEN created_at > NOW() - INTERVAL '1 day' THEN '📅 TODAY'
        ELSE '⏰ OLDER'
    END as age_indicator
FROM youtube_transcript_master
ORDER BY created_at DESC
LIMIT 10;

-- 2. Check if we have any transcripts from the enhanced service (not just metadata_extraction)
SELECT 
    'ENHANCED SERVICE USAGE' as check_type,
    source,
    COUNT(*) as count,
    AVG(confidence) as avg_confidence,
    MAX(created_at) as latest_created
FROM youtube_transcript_master
GROUP BY source
ORDER BY latest_created DESC;

-- 3. Look for today's transcripts specifically
SELECT 
    'TODAYS TRANSCRIPTS' as check_type,
    video_id,
    source,
    confidence,
    LENGTH(transcript) as transcript_length,
    created_at,
    LEFT(transcript, 200) as transcript_preview
FROM youtube_transcript_master
WHERE created_at::date = CURRENT_DATE
ORDER BY created_at DESC;

-- 4. Check if the processed video created a transcript entry
SELECT 
    'HISTORICAL PROCESSING VERIFICATION' as check_type,
    COUNT(*) as transcripts_today,
    COUNT(*) FILTER (WHERE source != 'metadata_extraction') as enhanced_extractions,
    COUNT(*) FILTER (WHERE source = 'youtube_auto') as youtube_metadata,
    COUNT(*) FILTER (WHERE source = 'youtube_captions') as youtube_captions,
    COUNT(*) FILTER (WHERE source = 'third_party') as third_party,
    COUNT(*) FILTER (WHERE source = 'fallback') as fallback_generated
FROM youtube_transcript_master
WHERE created_at::date = CURRENT_DATE;