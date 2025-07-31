-- Create system_config table if it doesn't exist
CREATE TABLE IF NOT EXISTS system_config (
  id SERIAL PRIMARY KEY,
  enable_auto_monitoring BOOLEAN DEFAULT true,
  last_global_check TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  monitoring_interval_hours INTEGER DEFAULT 1,
  default_content_priority INTEGER DEFAULT 50,
  max_concurrent_processing INTEGER DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default configuration if table is empty
INSERT INTO system_config (
  enable_auto_monitoring,
  last_global_check,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
) 
SELECT 
  true,
  NOW(),
  1,
  50,
  5
WHERE NOT EXISTS (SELECT 1 FROM system_config);

-- Create function to update system health check
CREATE OR REPLACE FUNCTION update_system_health_check()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Update the last check time
  UPDATE system_config 
  SET last_global_check = NOW()
  WHERE id = (SELECT id FROM system_config ORDER BY id DESC LIMIT 1);
  
  -- If no record exists, create one
  INSERT INTO system_config (
    enable_auto_monitoring,
    last_global_check,
    monitoring_interval_hours,
    default_content_priority,
    max_concurrent_processing
  ) 
  SELECT 
    true,
    NOW(),
    1,
    50,
    5
  WHERE NOT EXISTS (SELECT 1 FROM system_config);
END;
$$;