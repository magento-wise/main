-- Customer Usage Tracking System
-- SQL functions and tables for monitoring customer plan limits
-- Uses existing billing_plans table structure

-- Create monthly usage tracking table
CREATE TABLE IF NOT EXISTS monthly_usage_stats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  month_year TEXT NOT NULL, -- Format: 'YYYY-MM'
  articles_generated INTEGER DEFAULT 0,
  youtube_channels_connected INTEGER DEFAULT 0,
  api_calls_made INTEGER DEFAULT 0,
  total_processing_time_minutes INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(customer_id, month_year)
);

-- Create usage alerts table
CREATE TABLE IF NOT EXISTS usage_alerts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('approaching_limit', 'limit_exceeded', 'usage_spike')),
  resource_type TEXT NOT NULL CHECK (resource_type IN ('articles', 'channels', 'api_calls')),
  current_usage INTEGER NOT NULL,
  limit_value INTEGER NOT NULL,
  percentage_used DECIMAL(5,2) NOT NULL,
  message TEXT,
  acknowledged BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Function to get current month usage for a customer
CREATE OR REPLACE FUNCTION get_current_month_usage(p_customer_id UUID)
RETURNS TABLE(
  articles_used INTEGER,
  channels_used INTEGER,
  articles_limit INTEGER,
  channels_limit INTEGER,
  usage_percentage_articles DECIMAL(5,2),
  usage_percentage_channels DECIMAL(5,2),
  days_remaining INTEGER
) AS $$
DECLARE
  v_customer RECORD;
  v_billing_plan RECORD;
  v_override RECORD;
  v_articles_used INTEGER;
  v_channels_used INTEGER;
  v_articles_limit INTEGER;
  v_channels_limit INTEGER;
  v_period_start TIMESTAMP WITH TIME ZONE;
  v_period_end TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Get customer and their plan
  SELECT c.*, bp.max_articles_per_month, bp.max_channels
  INTO v_customer
  FROM customers c
  LEFT JOIN billing_plans bp ON c.plan_id = bp.id
  WHERE c.id = p_customer_id;
  
  -- If no billing plan assigned, use free plan defaults
  IF v_customer.max_articles_per_month IS NULL THEN
    v_articles_limit := 10; -- Free plan default
    v_channels_limit := 2;  -- Free plan default
  ELSE
    v_articles_limit := v_customer.max_articles_per_month;
    v_channels_limit := v_customer.max_channels;
  END IF;
  
  -- Check for user overrides
  SELECT upo.articles_per_month_override, upo.max_channels_override
  INTO v_override
  FROM user_plan_overrides upo
  WHERE upo.user_id = v_customer.user_id
  LIMIT 1;
  
  -- Apply overrides if they exist
  IF v_override.articles_per_month_override IS NOT NULL THEN
    v_articles_limit := v_override.articles_per_month_override;
  END IF;
  
  IF v_override.max_channels_override IS NOT NULL THEN
    v_channels_limit := v_override.max_channels_override;
  END IF;
  
  -- Calculate billing period (current month)
  v_period_start := date_trunc('month', NOW());
  v_period_end := v_period_start + INTERVAL '1 month' - INTERVAL '1 day';
  
  -- Count articles in current period
  SELECT COUNT(*)
  INTO v_articles_used
  FROM articles 
  WHERE customer_id = p_customer_id 
  AND created_at >= v_period_start 
  AND created_at <= v_period_end;
  
  -- Count active YouTube channels
  SELECT COUNT(*)
  INTO v_channels_used
  FROM youtube_channels 
  WHERE customer_id = p_customer_id 
  AND active_status = true;
  
  RETURN QUERY SELECT 
    v_articles_used,
    v_channels_used,
    v_articles_limit,
    v_channels_limit,
    ROUND((v_articles_used::DECIMAL / NULLIF(v_articles_limit, 0)) * 100, 2),
    ROUND((v_channels_used::DECIMAL / NULLIF(v_channels_limit, 0)) * 100, 2),
    GREATEST(0, EXTRACT(DAYS FROM (v_period_end - NOW()))::INTEGER);
END;
$$ LANGUAGE plpgsql;

-- Function to get daily article usage
CREATE OR REPLACE FUNCTION get_daily_article_usage(
  p_customer_id UUID,
  p_start_date DATE DEFAULT NULL
)
RETURNS TABLE(
  date TEXT,
  articles_generated INTEGER,
  cumulative_articles INTEGER
) AS $$
DECLARE
  v_start_date DATE;
  v_period_start TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Get customer's billing period start if no start date provided
  IF p_start_date IS NULL THEN
    v_start_date := date_trunc('month', NOW())::DATE;
  ELSE
    v_start_date := p_start_date;
  END IF;
  
  RETURN QUERY
  WITH date_series AS (
    SELECT generate_series(
      v_start_date,
      CURRENT_DATE,
      '1 day'::interval
    )::date as day
  ),
  daily_counts AS (
    SELECT 
      created_at::date as day,
      COUNT(*) as count
    FROM articles 
    WHERE customer_id = p_customer_id 
    AND created_at::date >= v_start_date
    GROUP BY created_at::date
  )
  SELECT 
    ds.day::text,
    COALESCE(dc.count, 0)::integer,
    SUM(COALESCE(dc.count, 0)) OVER (ORDER BY ds.day)::integer
  FROM date_series ds
  LEFT JOIN daily_counts dc ON ds.day = dc.day
  ORDER BY ds.day;
END;
$$ LANGUAGE plpgsql;

-- Function to check and create usage alerts
CREATE OR REPLACE FUNCTION check_usage_limits(p_customer_id UUID)
RETURNS VOID AS $$
DECLARE
  v_usage RECORD;
  v_customer RECORD;
BEGIN
  -- Get current usage
  SELECT * FROM get_current_month_usage(p_customer_id) INTO v_usage;
  
  -- Get customer info
  SELECT plan, email, full_name FROM customers WHERE id = p_customer_id INTO v_customer;
  
  -- Check articles usage
  IF v_usage.usage_percentage_articles >= 90 AND v_usage.usage_percentage_articles < 100 THEN
    INSERT INTO usage_alerts (customer_id, alert_type, resource_type, current_usage, limit_value, percentage_used, message)
    VALUES (
      p_customer_id,
      'approaching_limit',
      'articles',
      v_usage.articles_used,
      v_usage.articles_limit,
      v_usage.usage_percentage_articles,
      format('You have used %s%% of your monthly article limit (%s of %s articles)', 
             v_usage.usage_percentage_articles, v_usage.articles_used, v_usage.articles_limit)
    )
    ON CONFLICT DO NOTHING;
  END IF;
  
  IF v_usage.usage_percentage_articles >= 100 THEN
    INSERT INTO usage_alerts (customer_id, alert_type, resource_type, current_usage, limit_value, percentage_used, message)
    VALUES (
      p_customer_id,
      'limit_exceeded',
      'articles',
      v_usage.articles_used,
      v_usage.articles_limit,
      v_usage.usage_percentage_articles,
      format('You have exceeded your monthly article limit (%s of %s articles)', 
             v_usage.articles_used, v_usage.articles_limit)
    )
    ON CONFLICT DO NOTHING;
  END IF;
  
  -- Check channels usage
  IF v_usage.usage_percentage_channels >= 90 THEN
    INSERT INTO usage_alerts (customer_id, alert_type, resource_type, current_usage, limit_value, percentage_used, message)
    VALUES (
      p_customer_id,
      'approaching_limit',
      'channels',
      v_usage.channels_used,
      v_usage.channels_limit,
      v_usage.usage_percentage_channels,
      format('You have used %s%% of your YouTube channel limit (%s of %s channels)', 
             v_usage.usage_percentage_channels, v_usage.channels_used, v_usage.channels_limit)
    )
    ON CONFLICT DO NOTHING;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to update monthly usage stats
CREATE OR REPLACE FUNCTION update_monthly_usage_stats(p_customer_id UUID)
RETURNS VOID AS $$
DECLARE
  v_current_month TEXT;
  v_articles_count INTEGER;
  v_channels_count INTEGER;
BEGIN
  v_current_month := to_char(NOW(), 'YYYY-MM');
  
  -- Count articles in current month
  SELECT COUNT(*)
  INTO v_articles_count
  FROM articles 
  WHERE customer_id = p_customer_id 
  AND date_trunc('month', created_at) = date_trunc('month', NOW());
  
  -- Count active channels
  SELECT COUNT(*)
  INTO v_channels_count
  FROM youtube_channels 
  WHERE customer_id = p_customer_id 
  AND active_status = true;
  
  -- Upsert monthly stats
  INSERT INTO monthly_usage_stats (customer_id, month_year, articles_generated, youtube_channels_connected)
  VALUES (p_customer_id, v_current_month, v_articles_count, v_channels_count)
  ON CONFLICT (customer_id, month_year) 
  DO UPDATE SET 
    articles_generated = EXCLUDED.articles_generated,
    youtube_channels_connected = EXCLUDED.youtube_channels_connected,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_monthly_usage_stats_customer_month
ON monthly_usage_stats (customer_id, month_year);

CREATE INDEX IF NOT EXISTS idx_usage_alerts_customer_type
ON usage_alerts (customer_id, alert_type, acknowledged);

CREATE INDEX IF NOT EXISTS idx_articles_customer_created
ON articles (customer_id, created_at);

-- Enable RLS on new tables
ALTER TABLE monthly_usage_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_alerts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Allow customers to view their own monthly stats"
ON monthly_usage_stats FOR SELECT
TO authenticated
USING (customer_id IN (
  SELECT id FROM customers WHERE user_id = auth.uid()
));

CREATE POLICY "Allow customers to view their own usage alerts"
ON usage_alerts FOR SELECT
TO authenticated
USING (customer_id IN (
  SELECT id FROM customers WHERE user_id = auth.uid()
));

CREATE POLICY "Allow service role to manage usage data"
ON monthly_usage_stats FOR ALL
TO service_role
USING (true);

CREATE POLICY "Allow service role to manage usage alerts"
ON usage_alerts FOR ALL
TO service_role
USING (true);

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_current_month_usage(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_daily_article_usage(UUID, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION check_usage_limits(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_monthly_usage_stats(UUID) TO authenticated; 