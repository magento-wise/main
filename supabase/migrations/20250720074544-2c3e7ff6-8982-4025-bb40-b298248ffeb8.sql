-- Ensure the current user is properly set as an owner
INSERT INTO owner_config (owner_user_id, system_status)
VALUES ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'active')
ON CONFLICT (owner_user_id) 
DO UPDATE SET 
  system_status = 'active',
  updated_at = now();