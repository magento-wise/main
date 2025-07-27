-- Queue System for Asynchronous Processing
-- This migration creates tables and functions for managing processing queues

-- Create enum for job status
CREATE TYPE job_status AS ENUM (
  'pending',
  'processing', 
  'completed',
  'failed',
  'cancelled',
  'retrying'
);

-- Create enum for job priority
CREATE TYPE job_priority AS ENUM (
  'low',
  'normal', 
  'high',
  'urgent'
);

-- Create enum for job type
CREATE TYPE job_type AS ENUM (
  'speech_to_text',
  'audio_analysis',
  'ai_analysis',
  'generate_recommendations',
  'full_analysis'
);

-- Create processing_queue table
CREATE TABLE processing_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id UUID NOT NULL REFERENCES sales_calls(id) ON DELETE CASCADE,
  job_type job_type NOT NULL,
  priority job_priority DEFAULT 'normal',
  status job_status DEFAULT 'pending',
  
  -- Job configuration
  config JSONB DEFAULT '{}',
  
  -- Progress tracking
  progress_percentage INTEGER DEFAULT 0,
  current_step TEXT,
  total_steps INTEGER DEFAULT 1,
  
  -- Timing information
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  estimated_completion TIMESTAMP WITH TIME ZONE,
  
  -- Worker information
  worker_id TEXT,
  worker_instance TEXT,
  
  -- Error handling
  error_message TEXT,
  error_details JSONB,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  
  -- Dependencies
  depends_on UUID[] DEFAULT '{}',
  
  -- Metadata
  metadata JSONB DEFAULT '{}'
);

-- Create indexes for better performance
CREATE INDEX idx_processing_queue_status ON processing_queue(status);
CREATE INDEX idx_processing_queue_priority ON processing_queue(priority);
CREATE INDEX idx_processing_queue_job_type ON processing_queue(job_type);
CREATE INDEX idx_processing_queue_call_id ON processing_queue(call_id);
CREATE INDEX idx_processing_queue_created_at ON processing_queue(created_at);
CREATE INDEX idx_processing_queue_worker ON processing_queue(worker_id, worker_instance);

-- Composite index for queue processing
CREATE INDEX idx_processing_queue_processing ON processing_queue(status, priority, created_at) 
WHERE status IN ('pending', 'retrying');

-- Create queue_workers table to track active workers
CREATE TABLE queue_workers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id TEXT NOT NULL UNIQUE,
  worker_instance TEXT NOT NULL,
  worker_type TEXT NOT NULL, -- 'edge_function', 'background_job', etc.
  
  -- Worker status
  status TEXT DEFAULT 'idle', -- 'idle', 'busy', 'offline'
  last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT now(),
  
  -- Worker capabilities
  supported_job_types job_type[] DEFAULT '{}',
  max_concurrent_jobs INTEGER DEFAULT 1,
  current_job_count INTEGER DEFAULT 0,
  
  -- Worker metadata
  metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create index for worker lookup
CREATE INDEX idx_queue_workers_status ON queue_workers(status, last_heartbeat);
CREATE INDEX idx_queue_workers_type ON queue_workers(worker_type);

-- Create queue_metrics table for monitoring
CREATE TABLE queue_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_name TEXT NOT NULL,
  metric_value NUMERIC NOT NULL,
  metric_type TEXT NOT NULL, -- 'counter', 'gauge', 'histogram'
  
  -- Dimensions
  job_type job_type,
  priority job_priority,
  status job_status,
  worker_id TEXT,
  
  -- Metadata
  labels JSONB DEFAULT '{}',
  
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create index for metrics queries
CREATE INDEX idx_queue_metrics_name_time ON queue_metrics(metric_name, recorded_at);
CREATE INDEX idx_queue_metrics_job_type ON queue_metrics(job_type, recorded_at);

-- Enable RLS for security
ALTER TABLE processing_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE queue_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE queue_metrics ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own queue jobs" 
  ON processing_queue 
  FOR SELECT 
  USING (
    call_id IN (
      SELECT id FROM sales_calls 
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "System can manage all queue jobs" 
  ON processing_queue 
  FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

-- Workers table policies (system access only)
CREATE POLICY "System can manage workers" 
  ON queue_workers 
  FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

-- Metrics table policies (system access only)
CREATE POLICY "System can manage metrics" 
  ON queue_metrics 
  FOR ALL 
  USING (auth.jwt() ->> 'role' = 'service_role');

-- Add realtime for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE processing_queue;
ALTER PUBLICATION supabase_realtime ADD TABLE queue_workers;
ALTER PUBLICATION supabase_realtime ADD TABLE queue_metrics;

-- Set replica identity for realtime
ALTER TABLE processing_queue REPLICA IDENTITY FULL;
ALTER TABLE queue_workers REPLICA IDENTITY FULL;
ALTER TABLE queue_metrics REPLICA IDENTITY FULL;

-- Function to get next job from queue
CREATE OR REPLACE FUNCTION get_next_queue_job(
  worker_id_param TEXT,
  supported_types job_type[] DEFAULT NULL
)
RETURNS TABLE(
  job_id UUID,
  call_id UUID,
  job_type job_type,
  priority job_priority,
  config JSONB,
  metadata JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  job_record RECORD;
BEGIN
  -- Lock and get the next available job
  SELECT pq.id, pq.call_id, pq.job_type, pq.priority, pq.config, pq.metadata
  INTO job_record
  FROM processing_queue pq
  WHERE pq.status = 'pending'
    AND (supported_types IS NULL OR pq.job_type = ANY(supported_types))
    AND (
      pq.depends_on IS NULL 
      OR pq.depends_on = '{}' 
      OR NOT EXISTS (
        SELECT 1 FROM processing_queue dep 
        WHERE dep.id = ANY(pq.depends_on) 
        AND dep.status NOT IN ('completed', 'cancelled')
      )
    )
  ORDER BY 
    CASE pq.priority
      WHEN 'urgent' THEN 1
      WHEN 'high' THEN 2
      WHEN 'normal' THEN 3
      WHEN 'low' THEN 4
    END,
    pq.created_at
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  -- If no job found, return empty
  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- Update job status to processing
  UPDATE processing_queue 
  SET 
    status = 'processing',
    started_at = now(),
    worker_id = worker_id_param,
    updated_at = now()
  WHERE id = job_record.id;

  -- Update worker status
  UPDATE queue_workers 
  SET 
    status = 'busy',
    current_job_count = current_job_count + 1,
    last_heartbeat = now(),
    updated_at = now()
  WHERE worker_id = worker_id_param;

  -- Return job details
  job_id := job_record.id;
  call_id := job_record.call_id;
  job_type := job_record.job_type;
  priority := job_record.priority;
  config := job_record.config;
  metadata := job_record.metadata;
  
  RETURN NEXT;
END;
$$;

-- Function to update job progress
CREATE OR REPLACE FUNCTION update_job_progress(
  job_id_param UUID,
  progress_param INTEGER,
  current_step_param TEXT DEFAULT NULL,
  estimated_completion_param TIMESTAMP WITH TIME ZONE DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE processing_queue 
  SET 
    progress_percentage = progress_param,
    current_step = COALESCE(current_step_param, current_step),
    estimated_completion = COALESCE(estimated_completion_param, estimated_completion),
    updated_at = now()
  WHERE id = job_id_param;
  
  RETURN FOUND;
END;
$$;

-- Function to complete job
CREATE OR REPLACE FUNCTION complete_job(
  job_id_param UUID,
  result_data JSONB DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  job_worker_id TEXT;
BEGIN
  -- Get worker ID and update job
  UPDATE processing_queue 
  SET 
    status = 'completed',
    progress_percentage = 100,
    completed_at = now(),
    metadata = COALESCE(metadata, '{}') || COALESCE(result_data, '{}'),
    updated_at = now()
  WHERE id = job_id_param
  RETURNING worker_id INTO job_worker_id;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  -- Update worker status
  UPDATE queue_workers 
  SET 
    current_job_count = GREATEST(current_job_count - 1, 0),
    status = CASE 
      WHEN current_job_count - 1 <= 0 THEN 'idle'
      ELSE 'busy'
    END,
    last_heartbeat = now(),
    updated_at = now()
  WHERE worker_id = job_worker_id;
  
  RETURN TRUE;
END;
$$;

-- Function to fail job
CREATE OR REPLACE FUNCTION fail_job(
  job_id_param UUID,
  error_message_param TEXT,
  error_details_param JSONB DEFAULT NULL,
  should_retry BOOLEAN DEFAULT TRUE
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  job_record RECORD;
  job_worker_id TEXT;
BEGIN
  -- Get job details
  SELECT retry_count, max_retries, worker_id
  INTO job_record
  FROM processing_queue 
  WHERE id = job_id_param;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  job_worker_id := job_record.worker_id;

  -- Determine if we should retry
  IF should_retry AND job_record.retry_count < job_record.max_retries THEN
    -- Schedule for retry
    UPDATE processing_queue 
    SET 
      status = 'retrying',
      error_message = error_message_param,
      error_details = error_details_param,
      retry_count = retry_count + 1,
      worker_id = NULL,
      started_at = NULL,
      updated_at = now()
    WHERE id = job_id_param;
  ELSE
    -- Mark as failed
    UPDATE processing_queue 
    SET 
      status = 'failed',
      error_message = error_message_param,
      error_details = error_details_param,
      completed_at = now(),
      updated_at = now()
    WHERE id = job_id_param;
  END IF;

  -- Update worker status
  UPDATE queue_workers 
  SET 
    current_job_count = GREATEST(current_job_count - 1, 0),
    status = CASE 
      WHEN current_job_count - 1 <= 0 THEN 'idle'
      ELSE 'busy'
    END,
    last_heartbeat = now(),
    updated_at = now()
  WHERE worker_id = job_worker_id;
  
  RETURN TRUE;
END;
$$;

-- Function to register worker
CREATE OR REPLACE FUNCTION register_worker(
  worker_id_param TEXT,
  worker_instance_param TEXT,
  worker_type_param TEXT,
  supported_types job_type[] DEFAULT '{}',
  max_concurrent INTEGER DEFAULT 1
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO queue_workers (
    worker_id,
    worker_instance,
    worker_type,
    supported_job_types,
    max_concurrent_jobs,
    status,
    last_heartbeat
  )
  VALUES (
    worker_id_param,
    worker_instance_param,
    worker_type_param,
    supported_types,
    max_concurrent,
    'idle',
    now()
  )
  ON CONFLICT (worker_id) DO UPDATE SET
    worker_instance = worker_instance_param,
    worker_type = worker_type_param,
    supported_job_types = supported_types,
    max_concurrent_jobs = max_concurrent,
    status = 'idle',
    last_heartbeat = now(),
    updated_at = now();
    
  RETURN TRUE;
END;
$$;

-- Function to record metrics
CREATE OR REPLACE FUNCTION record_queue_metric(
  metric_name_param TEXT,
  metric_value_param NUMERIC,
  metric_type_param TEXT DEFAULT 'gauge',
  job_type_param job_type DEFAULT NULL,
  priority_param job_priority DEFAULT NULL,
  status_param job_status DEFAULT NULL,
  worker_id_param TEXT DEFAULT NULL,
  labels_param JSONB DEFAULT '{}'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO queue_metrics (
    metric_name,
    metric_value,
    metric_type,
    job_type,
    priority,
    status,
    worker_id,
    labels
  )
  VALUES (
    metric_name_param,
    metric_value_param,
    metric_type_param,
    job_type_param,
    priority_param,
    status_param,
    worker_id_param,
    labels_param
  );
  
  RETURN TRUE;
END;
$$;

-- Function to cleanup old jobs and metrics
CREATE OR REPLACE FUNCTION cleanup_old_queue_data()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete completed/failed jobs older than 7 days
  DELETE FROM processing_queue 
  WHERE status IN ('completed', 'failed', 'cancelled')
    AND completed_at < NOW() - INTERVAL '7 days';
  
  -- Delete metrics older than 30 days
  DELETE FROM queue_metrics 
  WHERE recorded_at < NOW() - INTERVAL '30 days';
  
  -- Mark workers as offline if no heartbeat for 5 minutes
  UPDATE queue_workers 
  SET status = 'offline'
  WHERE last_heartbeat < NOW() - INTERVAL '5 minutes'
    AND status != 'offline';
END;
$$;

-- Create trigger to automatically update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers
CREATE TRIGGER update_processing_queue_updated_at 
  BEFORE UPDATE ON processing_queue 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_queue_workers_updated_at 
  BEFORE UPDATE ON queue_workers 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create view for queue statistics
CREATE VIEW queue_statistics AS
SELECT 
  job_type,
  priority,
  status,
  COUNT(*) as job_count,
  AVG(EXTRACT(EPOCH FROM (completed_at - started_at))) as avg_processing_time_seconds,
  AVG(progress_percentage) as avg_progress,
  COUNT(*) FILTER (WHERE retry_count > 0) as retried_jobs,
  MAX(created_at) as latest_job_created
FROM processing_queue
GROUP BY job_type, priority, status;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON queue_statistics TO authenticated;
GRANT EXECUTE ON FUNCTION get_next_queue_job TO service_role;
GRANT EXECUTE ON FUNCTION update_job_progress TO service_role;
GRANT EXECUTE ON FUNCTION complete_job TO service_role;
GRANT EXECUTE ON FUNCTION fail_job TO service_role;
GRANT EXECUTE ON FUNCTION register_worker TO service_role;
GRANT EXECUTE ON FUNCTION record_queue_metric TO service_role;
GRANT EXECUTE ON FUNCTION cleanup_old_queue_data TO service_role;