-- Add monitoring retry policy columns to youtube_channels table
ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS monitoring_status TEXT DEFAULT 'active' CHECK (monitoring_status IN ('active', 'error', 'disabled'));

ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS last_monitoring_error TEXT;

ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS next_retry_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS retry_attempts INTEGER DEFAULT 0;

ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS last_error_alert_sent_at TIMESTAMP WITH TIME ZONE;

-- Create index for efficient retry queries
CREATE INDEX IF NOT EXISTS idx_youtube_channels_retry 
ON public.youtube_channels (monitoring_status, next_retry_at) 
WHERE monitoring_status = 'error';

-- Create function to calculate next retry time with exponential backoff
CREATE OR REPLACE FUNCTION calculate_next_retry_time(attempt_count INTEGER)
RETURNS INTERVAL AS $$
BEGIN
  CASE 
    WHEN attempt_count = 1 THEN RETURN INTERVAL '30 minutes';
    WHEN attempt_count = 2 THEN RETURN INTERVAL '1 hour';
    WHEN attempt_count = 3 THEN RETURN INTERVAL '2 hours';
    ELSE RETURN INTERVAL '6 hours'; -- Max delay for 4th+ attempts
  END CASE;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Create function to handle monitoring failure
CREATE OR REPLACE FUNCTION handle_monitoring_failure(
  p_channel_id TEXT,
  p_customer_id UUID,
  p_error_message TEXT
)
RETURNS VOID AS $$
DECLARE
  current_attempts INTEGER;
  next_retry_interval INTERVAL;
BEGIN
  -- Get current retry attempts
  SELECT retry_attempts INTO current_attempts
  FROM public.youtube_channels
  WHERE channel_id = p_channel_id AND customer_id = p_customer_id;
  
  -- Increment retry attempts
  current_attempts := COALESCE(current_attempts, 0) + 1;
  
  -- Calculate next retry time
  next_retry_interval := calculate_next_retry_time(current_attempts);
  
  -- Update channel with error status and retry info
  UPDATE public.youtube_channels
  SET 
    monitoring_status = 'error',
    last_monitoring_error = p_error_message,
    next_retry_at = NOW() + next_retry_interval,
    retry_attempts = current_attempts,
    updated_at = NOW()
  WHERE channel_id = p_channel_id AND customer_id = p_customer_id;
  
  -- Log the error
  RAISE NOTICE 'Channel % monitoring failed (attempt %): %. Next retry at: %', 
    p_channel_id, current_attempts, p_error_message, NOW() + next_retry_interval;
END;
$$ LANGUAGE plpgsql;

-- Create function to handle monitoring success (reset error state)
CREATE OR REPLACE FUNCTION handle_monitoring_success(
  p_channel_id TEXT,
  p_customer_id UUID
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.youtube_channels
  SET 
    monitoring_status = 'active',
    last_monitoring_error = NULL,
    next_retry_at = NULL,
    retry_attempts = 0,
    last_error_alert_sent_at = NULL,
    updated_at = NOW()
  WHERE channel_id = p_channel_id AND customer_id = p_customer_id;
  
  RAISE NOTICE 'Channel % monitoring restored successfully', p_channel_id;
END;
$$ LANGUAGE plpgsql;

-- Create function to check if error alert should be sent
CREATE OR REPLACE FUNCTION should_send_error_alert(
  p_channel_id TEXT,
  p_customer_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
  last_alert_sent TIMESTAMP WITH TIME ZONE;
  current_error TEXT;
  previous_error TEXT;
BEGIN
  SELECT 
    last_error_alert_sent_at,
    last_monitoring_error
  INTO last_alert_sent, current_error
  FROM public.youtube_channels
  WHERE channel_id = p_channel_id AND customer_id = p_customer_id;
  
  -- Send alert if:
  -- 1. Never sent an alert before, OR
  -- 2. Error persists beyond 24 hours, OR  
  -- 3. Error message has changed
  IF last_alert_sent IS NULL OR 
     last_alert_sent < NOW() - INTERVAL '24 hours' THEN
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql;