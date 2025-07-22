-- Reset YouTube API key quotas to fix the quota exhaustion issue
UPDATE youtube_api_keys 
SET daily_quota_used = 0,
    error_count = 0,
    updated_at = now()
WHERE is_active = true;