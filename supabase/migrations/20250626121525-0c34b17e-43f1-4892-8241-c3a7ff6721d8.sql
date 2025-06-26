
-- Add new columns to content_queue table for intelligent prioritization (fixed syntax)
ALTER TABLE content_queue 
ADD COLUMN customer_plan TEXT DEFAULT 'starter',
ADD COLUMN customer_lifetime_value DECIMAL DEFAULT 0,
ADD COLUMN business_priority_score INTEGER DEFAULT 50,
ADD COLUMN estimated_processing_time INTEGER DEFAULT 10, -- minutes
ADD COLUMN queue_position INTEGER DEFAULT 0,
ADD COLUMN urgency_level TEXT DEFAULT 'normal'; -- 'low', 'normal', 'high', 'urgent'

-- Create index for efficient priority-based queries
CREATE INDEX idx_content_queue_priority ON content_queue(
  business_priority_score DESC, 
  created_at ASC
) WHERE status = 'pending';

-- Create a table for queue metrics and analytics
CREATE TABLE queue_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_date DATE NOT NULL DEFAULT CURRENT_DATE,
  avg_wait_time_minutes INTEGER DEFAULT 0,
  total_processed INTEGER DEFAULT 0,
  total_pending INTEGER DEFAULT 0,
  processing_speed_per_hour DECIMAL DEFAULT 0,
  customer_satisfaction_score DECIMAL DEFAULT 0,
  queue_health_score INTEGER DEFAULT 100,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create index for queue metrics queries
CREATE INDEX idx_queue_metrics_date ON queue_metrics(metric_date DESC);

-- Enable RLS for queue_metrics (admin only access)
ALTER TABLE queue_metrics ENABLE ROW LEVEL SECURITY;

-- Create policy for admin access to queue metrics
CREATE POLICY "Admins can manage queue metrics" 
  ON queue_metrics 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM customers 
      WHERE user_id = auth.uid() 
      AND strategy_settings->>'user_role' = 'owner'
    )
  );

-- Create a function to calculate business priority score
CREATE OR REPLACE FUNCTION calculate_business_priority_score(
  p_customer_plan TEXT,
  p_customer_ltv DECIMAL,
  p_urgency_level TEXT,
  p_created_at TIMESTAMP,
  p_customer_id UUID DEFAULT NULL
) RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  base_score INTEGER := 50;
  plan_bonus INTEGER := 0;
  ltv_bonus INTEGER := 0;
  urgency_bonus INTEGER := 0;
  time_bonus INTEGER := 0;
  retention_bonus INTEGER := 0;
  hours_waiting INTEGER;
BEGIN
  -- Plan tier scoring
  CASE p_customer_plan
    WHEN 'enterprise' THEN plan_bonus := 100;
    WHEN 'pro' THEN plan_bonus := 75;
    WHEN 'starter' THEN plan_bonus := 50;
    ELSE plan_bonus := 25;
  END CASE;

  -- LTV scoring
  IF p_customer_ltv > 500 THEN
    ltv_bonus := 20;
  ELSIF p_customer_ltv > 200 THEN
    ltv_bonus := 10;
  ELSE
    ltv_bonus := 0;
  END IF;

  -- Urgency level scoring
  CASE p_urgency_level
    WHEN 'urgent' THEN urgency_bonus := 30;
    WHEN 'high' THEN urgency_bonus := 15;
    WHEN 'normal' THEN urgency_bonus := 0;
    WHEN 'low' THEN urgency_bonus := -10;
    ELSE urgency_bonus := 0;
  END CASE;

  -- Time in queue bonus (1 point per hour)
  hours_waiting := EXTRACT(EPOCH FROM (NOW() - p_created_at)) / 3600;
  time_bonus := LEAST(hours_waiting::INTEGER, 48); -- Cap at 48 hours

  -- Customer retention risk (simplified logic)
  IF p_customer_id IS NOT NULL THEN
    -- Check if customer has had recent issues or complaints
    SELECT CASE 
      WHEN COUNT(*) > 2 THEN 25 -- High risk customer
      WHEN COUNT(*) > 0 THEN 10 -- Some risk
      ELSE 0 
    END INTO retention_bonus
    FROM support_tickets 
    WHERE customer_id = p_customer_id 
    AND created_at > NOW() - INTERVAL '30 days'
    AND priority IN ('high', 'urgent');
  END IF;

  RETURN plan_bonus + ltv_bonus + urgency_bonus + time_bonus + retention_bonus;
END;
$$;

-- Create a function to update queue positions
CREATE OR REPLACE FUNCTION update_queue_positions()
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  queue_item RECORD;
  position_counter INTEGER := 1;
BEGIN
  -- Update priority scores first
  UPDATE content_queue 
  SET business_priority_score = calculate_business_priority_score(
    customer_plan,
    customer_lifetime_value,
    urgency_level,
    created_at,
    client_id
  )
  WHERE status = 'pending';

  -- Update queue positions based on priority score
  FOR queue_item IN (
    SELECT id 
    FROM content_queue 
    WHERE status = 'pending'
    ORDER BY business_priority_score DESC, created_at ASC
  ) LOOP
    UPDATE content_queue 
    SET queue_position = position_counter 
    WHERE id = queue_item.id;
    
    position_counter := position_counter + 1;
  END LOOP;
END;
$$;

-- Create trigger to automatically update priority when queue items are inserted/updated
CREATE OR REPLACE FUNCTION trigger_update_queue_priority()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Calculate and set the priority score
  NEW.business_priority_score := calculate_business_priority_score(
    NEW.customer_plan,
    NEW.customer_lifetime_value,
    NEW.urgency_level,
    NEW.created_at,
    NEW.client_id
  );
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_queue_priority_trigger
  BEFORE INSERT OR UPDATE ON content_queue
  FOR EACH ROW
  EXECUTE FUNCTION trigger_update_queue_priority();
