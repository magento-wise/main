-- Add rotation status column to platform_api_keys table (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='platform_api_keys' AND column_name='rotation_status') THEN
        ALTER TABLE platform_api_keys 
        ADD COLUMN rotation_status TEXT 
        CHECK (rotation_status IN ('in_use', 'cooldown', 'excluded')) 
        DEFAULT 'in_use';
    END IF;
END $$;

-- Create index for better performance on rotation queries
CREATE INDEX IF NOT EXISTS idx_platform_api_keys_rotation_status 
ON platform_api_keys(provider, rotation_status, last_rotation_at);

-- Update existing YouTube keys to have proper rotation status based on current status
UPDATE platform_api_keys 
SET rotation_status = CASE 
  WHEN status = 'active' AND daily_quota_used < (daily_quota_limit * 0.9) THEN 'in_use'
  WHEN status = 'active' AND daily_quota_used >= (daily_quota_limit * 0.9) THEN 'cooldown'
  WHEN status IN ('failed', 'disabled') THEN 'excluded'
  ELSE 'in_use'
END
WHERE provider = 'youtube' AND rotation_status IS NULL;

-- Create function to update rotation status automatically
CREATE OR REPLACE FUNCTION update_api_key_rotation_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Auto-update rotation status based on usage and errors
  IF NEW.provider = 'youtube' THEN
    -- Set to excluded if failed or disabled
    IF NEW.status IN ('failed', 'disabled') THEN
      NEW.rotation_status := 'excluded';
    -- Set to cooldown if approaching quota limit (90%+)
    ELSIF NEW.status = 'active' AND NEW.daily_quota_used >= (NEW.daily_quota_limit * 0.9) THEN
      NEW.rotation_status := 'cooldown';
    -- Set to in_use if active and under quota
    ELSIF NEW.status = 'active' AND NEW.daily_quota_used < (NEW.daily_quota_limit * 0.9) THEN
      NEW.rotation_status := 'in_use';
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if it exists and create new one
DROP TRIGGER IF EXISTS trigger_update_rotation_status ON platform_api_keys;
CREATE TRIGGER trigger_update_rotation_status
  BEFORE UPDATE ON platform_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION update_api_key_rotation_status();