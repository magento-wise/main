-- Verify Enhanced Transcript Service Integration
-- Run this after testing "Process 3 Videos" to check if transcripts are stored correctly

-- 1. Check transcripts created in the last hour (should include the recent processing)
SELECT 
    'RECENT TRANSCRIPT VERIFICATION' as check_type,
    video_id,
    source,
    confidence,
    LENGTH(transcript) as transcript_length,
    user_id,
    created_at,
    CASE 
        WHEN source IN ('youtube_captions', 'third_party', 'youtube_auto', 'fallback') THEN '✅ ENHANCED SERVICE'
        WHEN source = 'metadata_extraction' THEN '⚠️ OLD METHOD'
        ELSE '❓ UNKNOWN'
    END as service_type
FROM youtube_transcript_master
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC;

-- 2. Compare before and after - check transcript quality improvements
SELECT 
    'TRANSCRIPT QUALITY ANALYSIS' as check_type,
    source,
    COUNT(*) as count,
    AVG(LENGTH(transcript)) as avg_length,
    AVG(confidence) as avg_confidence,
    MIN(created_at) as first_created,
    MAX(created_at) as last_created
FROM youtube_transcript_master
GROUP BY source
ORDER BY last_created DESC;

-- 3. Check if the processed video has a transcript entry
SELECT 
    'TODAY''S PROCESSING SUMMARY' as check_type,
    COUNT(*) as total_transcripts,
    COUNT(*) FILTER (WHERE source = 'youtube_auto') as enhanced_metadata,
    COUNT(*) FILTER (WHERE source = 'youtube_captions') as youtube_captions,
    COUNT(*) FILTER (WHERE source = 'third_party') as third_party,
    COUNT(*) FILTER (WHERE source = 'fallback') as ai_fallback,
    COUNT(*) FILTER (WHERE source = 'metadata_extraction') as old_method,
    CASE 
        WHEN COUNT(*) FILTER (WHERE source IN ('youtube_auto', 'youtube_captions', 'third_party', 'fallback')) > 0 
        THEN '✅ ENHANCED SERVICE USED'
        ELSE '❌ STILL USING OLD METHOD'
    END as status
FROM youtube_transcript_master
WHERE created_at::date = CURRENT_DATE;

-- 4. Show sample transcript content to verify quality
SELECT 
    'SAMPLE TRANSCRIPT CONTENT' as check_type,
    video_id,
    source,
    confidence,
    LENGTH(transcript) as length,
    LEFT(transcript, 200) as preview,
    created_at
FROM youtube_transcript_master
WHERE created_at > NOW() - INTERVAL '2 hours'
ORDER BY created_at DESC
LIMIT 3;

-- 5. Check if historical_processing_log shows successful completion
SELECT 
    'HISTORICAL PROCESSING STATUS' as check_type,
    channel_id,
    channel_name,
    videos_processed,
    status,
    processing_completed_at,
    CASE 
        WHEN status = 'completed' AND videos_processed > 0 THEN '✅ SUCCESS'
        WHEN status = 'failed' THEN '❌ FAILED'
        WHEN status = 'processing' THEN '⏳ IN PROGRESS'
        ELSE '❓ UNKNOWN'
    END as result
FROM historical_processing_log
WHERE processing_completed_at > NOW() - INTERVAL '2 hours'
OR processing_started_at > NOW() - INTERVAL '2 hours'
ORDER BY processing_started_at DESC
LIMIT 5;