-- Add publishing settings to customers table
ALTER TABLE customers ADD COLUMN publishing_mode VARCHAR(20) DEFAULT 'manual';
ALTER TABLE customers ADD COLUMN publishing_interval_days INTEGER DEFAULT 3;
ALTER TABLE customers ADD COLUMN publishing_time TIME DEFAULT '10:00:00';
ALTER TABLE customers ADD COLUMN next_publish_date TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Add scheduled publishing to articles table
ALTER TABLE articles ADD COLUMN scheduled_publish_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Update articles table to include auto_publish_enabled column (if not exists)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name = 'articles' 
                 AND column_name = 'auto_publish_enabled') THEN
    ALTER TABLE articles ADD COLUMN auto_publish_enabled BOOLEAN DEFAULT false;
  END IF;
END $$;

-- Create function to calculate next publish date
CREATE OR REPLACE FUNCTION calculate_next_publish_date(
  customer_id UUID,
  reference_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
) RETURNS TIMESTAMP WITH TIME ZONE AS $$
DECLARE
  customer_settings RECORD;
  next_date TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Get customer publishing settings
  SELECT publishing_interval_days, publishing_time, next_publish_date
  INTO customer_settings
  FROM customers
  WHERE id = customer_id;
  
  -- If no next publish date is set, use reference date + interval
  IF customer_settings.next_publish_date IS NULL THEN
    next_date := (reference_date::DATE + customer_settings.publishing_interval_days * INTERVAL '1 day')::DATE + customer_settings.publishing_time;
  ELSE
    -- Use the existing next publish date
    next_date := customer_settings.next_publish_date;
  END IF;
  
  RETURN next_date;
END;
$$ LANGUAGE plpgsql;

-- Create function to update next publish date after publishing
CREATE OR REPLACE FUNCTION update_next_publish_date()
RETURNS TRIGGER AS $$
DECLARE
  customer_settings RECORD;
BEGIN
  -- Only update if article was just published
  IF NEW.published_at IS NOT NULL AND OLD.published_at IS NULL THEN
    -- Get customer settings
    SELECT publishing_interval_days, publishing_time, publishing_mode
    INTO customer_settings
    FROM customers
    WHERE id = NEW.customer_id;
    
    -- If auto publishing is enabled, update next publish date
    IF customer_settings.publishing_mode = 'auto' THEN
      UPDATE customers
      SET next_publish_date = (NEW.published_at::DATE + customer_settings.publishing_interval_days * INTERVAL '1 day')::DATE + customer_settings.publishing_time
      WHERE id = NEW.customer_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update next publish date
DROP TRIGGER IF EXISTS update_next_publish_date_trigger ON articles;
CREATE TRIGGER update_next_publish_date_trigger
  AFTER UPDATE ON articles
  FOR EACH ROW
  EXECUTE FUNCTION update_next_publish_date();