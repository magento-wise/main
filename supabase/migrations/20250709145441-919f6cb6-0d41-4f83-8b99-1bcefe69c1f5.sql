-- Insert the current user as an admin in owner_config
INSERT INTO owner_config (owner_user_id, system_status) 
VALUES ('7e8fedee-58bf-44a7-a8eb-de776671a510', 'active')
ON CONFLICT (owner_user_id) DO UPDATE SET
  system_status = 'active',
  updated_at = now();