-- Update the key status to failed when quota is exceeded and sync rotation status
UPDATE platform_api_keys 
SET status = 'failed',
    rotation_status = 'excluded',
    last_error_at = NOW(),
    notes = 'Quota exceeded - auto-updated by diagnostic alignment',
    updated_at = NOW()
WHERE id = 'e3f1c5af-2204-4691-96dd-2c1b32ec16c8';