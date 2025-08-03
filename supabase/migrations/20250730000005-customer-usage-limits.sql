-- Add usage limit columns to customers table
-- This migration adds columns for tracking customer usage limits

-- Add usage limit columns to customers table
ALTER TABLE customers 
ADD COLUMN IF NOT EXISTS articles_per_month INTEGER DEFAULT 10,
ADD COLUMN IF NOT EXISTS youtube_channels INTEGER DEFAULT 3,
ADD COLUMN IF NOT EXISTS current_plan TEXT DEFAULT 'Starter',
ADD COLUMN IF NOT EXISTS plan_start_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
ADD COLUMN IF NOT EXISTS plan_end_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS usage_reset_date TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Create customer usage tracking table
CREATE TABLE IF NOT EXISTS customer_usage_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  usage_type TEXT NOT NULL CHECK (usage_type IN ('article_created', 'channel_added', 'plan_changed')),
  usage_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create function to check if customer can create article
CREATE OR REPLACE FUNCTION can_create_article(
  p_customer_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_articles_limit INTEGER;
  v_articles_used INTEGER;
  v_current_month TEXT;
BEGIN
  -- Get customer's article limit
  SELECT articles_per_month INTO v_articles_limit
  FROM customers 
  WHERE id = p_customer_id;
  
  -- Get current month
  v_current_month := TO_CHAR(NOW(), 'YYYY-MM');
  
  -- Count articles created this month
  SELECT COUNT(*) INTO v_articles_used
  FROM articles 
  WHERE customer_id = p_customer_id 
    AND created_at >= v_current_month || '-01'
    AND created_at < v_current_month || '-32';
  
  -- Return true if usage is within limit
  RETURN v_articles_used < v_articles_limit;
END;
$$ LANGUAGE plpgsql;

-- Create function to check if customer can add YouTube channel
CREATE OR REPLACE FUNCTION can_add_youtube_channel(
  p_customer_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_channels_limit INTEGER;
  v_channels_used INTEGER;
BEGIN
  -- Get customer's channel limit
  SELECT youtube_channels INTO v_channels_limit
  FROM customers 
  WHERE id = p_customer_id;
  
  -- Count active YouTube channels
  SELECT COUNT(*) INTO v_channels_used
  FROM youtube_channels 
  WHERE customer_id = p_customer_id 
    AND active_status = true;
  
  -- Return true if usage is within limit
  RETURN v_channels_used < v_channels_limit;
END;
$$ LANGUAGE plpgsql;

-- Create function to get customer usage summary
CREATE OR REPLACE FUNCTION get_customer_usage_summary(
  p_customer_id UUID
) RETURNS TABLE(
  articles_limit INTEGER,
  articles_used INTEGER,
  articles_remaining INTEGER,
  channels_limit INTEGER,
  channels_used INTEGER,
  channels_remaining INTEGER,
  current_plan TEXT,
  usage_percentage_articles DECIMAL(5,2),
  usage_percentage_channels DECIMAL(5,2)
) AS $$
DECLARE
  v_articles_limit INTEGER;
  v_articles_used INTEGER;
  v_channels_limit INTEGER;
  v_channels_used INTEGER;
  v_current_month TEXT;
BEGIN
  -- Get customer limits
  SELECT 
    articles_per_month,
    youtube_channels,
    current_plan
  INTO v_articles_limit, v_channels_limit
  FROM customers 
  WHERE id = p_customer_id;
  
  -- Get current month
  v_current_month := TO_CHAR(NOW(), 'YYYY-MM');
  
  -- Count articles used this month
  SELECT COUNT(*) INTO v_articles_used
  FROM articles 
  WHERE customer_id = p_customer_id 
    AND created_at >= v_current_month || '-01'
    AND created_at < v_current_month || '-32';
  
  -- Count active channels
  SELECT COUNT(*) INTO v_channels_used
  FROM youtube_channels 
  WHERE customer_id = p_customer_id 
    AND active_status = true;
  
  RETURN QUERY
  SELECT 
    v_articles_limit,
    v_articles_used,
    GREATEST(0, v_articles_limit - v_articles_used),
    v_channels_limit,
    v_channels_used,
    GREATEST(0, v_channels_limit - v_channels_used),
    current_plan,
    CASE 
      WHEN v_articles_limit > 0 THEN (v_articles_used::DECIMAL / v_articles_limit) * 100
      ELSE 0 
    END,
    CASE 
      WHEN v_channels_limit > 0 THEN (v_channels_used::DECIMAL / v_channels_limit) * 100
      ELSE 0 
    END;
END;
$$ LANGUAGE plpgsql;

-- Create function to log usage
CREATE OR REPLACE FUNCTION log_customer_usage(
  p_customer_id UUID,
  p_usage_type TEXT,
  p_details JSONB DEFAULT NULL
) RETURNS VOID AS $$
BEGIN
  INSERT INTO customer_usage_log (
    customer_id,
    usage_type,
    details
  ) VALUES (
    p_customer_id,
    p_usage_type,
    p_details
  );
END;
$$ LANGUAGE plpgsql;

-- Create indexes for efficient usage tracking
CREATE INDEX IF NOT EXISTS idx_customer_usage_log_customer_date 
ON customer_usage_log (customer_id, usage_date);

CREATE INDEX IF NOT EXISTS idx_articles_customer_month 
ON articles (customer_id, created_at);

CREATE INDEX IF NOT EXISTS idx_youtube_channels_customer_active 
ON youtube_channels (customer_id, active_status);

-- Enable RLS on new table
ALTER TABLE customer_usage_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Allow customers to view their own usage log"
ON customer_usage_log FOR SELECT TO authenticated
USING (
  customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Allow service role to manage usage log"
ON customer_usage_log FOR ALL TO service_role USING (true);

-- Update existing customers with default limits if not set
UPDATE customers 
SET 
  articles_per_month = COALESCE(articles_per_month, 10),
  youtube_channels = COALESCE(youtube_channels, 3),
  current_plan = COALESCE(current_plan, 'Starter')
WHERE articles_per_month IS NULL OR youtube_channels IS NULL OR current_plan IS NULL; 