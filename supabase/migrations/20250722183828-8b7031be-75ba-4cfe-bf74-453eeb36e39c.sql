-- Reset the daily quota for the active API key to help recover from temporary issues
UPDATE platform_api_keys 
SET 
    daily_quota_used = 0,
    error_count = 0,
    updated_at = now()
WHERE provider = 'youtube' 
AND status = 'active';