-- Fix quota exceeded YouTube API key
-- Key ID: 08ede577-a3a7-4469-8ddd-10518eec9d44

-- Update the key to properly reflect quota exceeded status
UPDATE platform_api_keys 
SET 
    status = 'quota_exceeded',
    rotation_status = 'excluded',
    daily_quota_used = daily_quota_limit, -- Mark as fully used
    last_error_at = NOW(),
    last_error = 'Daily quota exceeded - auto-updated by diagnostic',
    quota_exceeded = true,
    notes = 'Quota exceeded - rotation system will skip this key until quota reset',
    updated_at = NOW()
WHERE id = '08ede577-a3a7-4469-8ddd-10518eec9d44'
AND provider = 'youtube';

-- Verify the update
SELECT 
    id,
    provider,
    status,
    rotation_status,
    daily_quota_used,
    daily_quota_limit,
    quota_exceeded,
    last_error,
    updated_at
FROM platform_api_keys 
WHERE id = '08ede577-a3a7-4469-8ddd-10518eec9d44'; 