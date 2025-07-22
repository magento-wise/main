-- Reset daily quota usage for active YouTube API keys to allow them to be used again
UPDATE youtube_api_keys 
SET 
    daily_quota_used = 0,
    last_error = NULL,
    error_count = 0,
    updated_at = now()
WHERE is_active = true;