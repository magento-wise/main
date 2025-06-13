
-- First, let's check the current status of videos in the content_queue
SELECT 
    video_id,
    video_title, 
    status,
    error_details,
    created_at
FROM content_queue 
ORDER BY created_at DESC;

-- Reset all videos back to 'pending' status so they can be processed again
UPDATE content_queue 
SET 
    status = 'pending',
    error_details = NULL,
    retry_count = 0,
    processing_started_at = NULL,
    processed_at = NULL
WHERE status IN ('error', 'processing', 'completed');

-- Verify that videos are now in 'pending' status
SELECT 
    COUNT(*) as total_videos,
    status,
    COUNT(*) FILTER (WHERE status = 'pending') as pending_videos
FROM content_queue 
GROUP BY status
ORDER BY status;
