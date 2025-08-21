-- Fix quota exceeded YouTube API key
-- Key ID: 08ede577-a3a7-4469-8ddd-10518eec9d44

-- Update the key to properly reflect quota exceeded status
UPDATE youtube_api_keys 
SET 
    status = 'quota_exceeded',
    daily_quota_used = daily_quota_limit, -- Mark as fully used
    last_error_at = NOW(),
    notes = 'Quota exceeded - rotation system will skip this key until quota reset',
    updated_at = NOW()
WHERE id = '08ede577-a3a7-4469-8ddd-10518eec9d44';

-- Verify the update
SELECT 
    id,
    status,
    daily_quota_used,
    daily_quota_limit,
    last_error_at,
    updated_at
FROM youtube_api_keys 
WHERE id = '08ede577-a3a7-4469-8ddd-10518eec9d44';