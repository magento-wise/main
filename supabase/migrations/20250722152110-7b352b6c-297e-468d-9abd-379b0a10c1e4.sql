-- Create RPC functions for updating YouTube API key statistics

-- Function to increment error count and set last error
CREATE OR REPLACE FUNCTION increment_error_count(key_id uuid, error_msg text)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE youtube_api_keys 
    SET 
        error_count = COALESCE(error_count, 0) + 1,
        last_error = error_msg
    WHERE id = key_id;
END;
$$;

-- Function to increment quota usage and set last used timestamp
CREATE OR REPLACE FUNCTION increment_quota_used(key_id uuid, quota_amount integer)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE youtube_api_keys 
    SET 
        daily_quota_used = COALESCE(daily_quota_used, 0) + quota_amount,
        last_used_at = NOW()
    WHERE id = key_id;
END;
$$;