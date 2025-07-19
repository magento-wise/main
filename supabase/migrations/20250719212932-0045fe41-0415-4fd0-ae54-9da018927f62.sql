-- Fix the owner_config table by adding a unique constraint and fixing conflicts
ALTER TABLE public.owner_config 
ADD CONSTRAINT owner_config_owner_user_id_unique UNIQUE (owner_user_id);

-- Now we can safely insert/update your owner record
INSERT INTO public.owner_config (owner_user_id, system_status, global_settings)
VALUES ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'active', '{}')
ON CONFLICT (owner_user_id) DO UPDATE SET
  system_status = 'active',
  updated_at = now();