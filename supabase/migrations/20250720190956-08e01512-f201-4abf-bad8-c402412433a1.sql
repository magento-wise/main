-- Deactivate the older duplicate YouTube API key record
UPDATE user_api_keys 
SET is_active = false, updated_at = NOW()
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511' 
  AND api_provider = 'youtube' 
  AND id = '02f7cb6e-6a53-4568-be37-1a090fe2ca66';