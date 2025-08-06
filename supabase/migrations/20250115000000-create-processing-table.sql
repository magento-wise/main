-- Create comprehensive Processing table for tracking all processing activities
-- This table will serve as a central hub for all processing-related data

CREATE TABLE IF NOT EXISTS public.processing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Core processing info
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  processing_type TEXT NOT NULL, -- 'article_generation', 'banner_creation', 'video_processing', 'channel_scan', 'enhancement'
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  priority INTEGER DEFAULT 5 CHECK (priority BETWEEN 1 AND 10),
  
  -- Content references
  article_id UUID REFERENCES articles(id) ON DELETE SET NULL,
  preview_id UUID REFERENCES article_previews(id) ON DELETE SET NULL,
  video_id TEXT,
  channel_id TEXT,
  
  -- Processing details
  progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage BETWEEN 0 AND 100),
  current_step TEXT, -- 'transcript_extraction', 'ai_analysis', 'content_generation', 'banner_creation', 'publishing'
  total_steps INTEGER DEFAULT 1,
  current_step_number INTEGER DEFAULT 1,
  
  -- Timing
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  estimated_completion TIMESTAMP WITH TIME ZONE,
  processing_duration_ms INTEGER,
  
  -- Error handling
  error_message TEXT,
  error_details JSONB DEFAULT '{}',
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  
  -- Resource usage
  tokens_used INTEGER DEFAULT 0,
  cost_usd DECIMAL(10,4) DEFAULT 0,
  api_calls_made INTEGER DEFAULT 0,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add indexes for efficient queries
CREATE INDEX idx_processing_user_id ON processing(user_id);
CREATE INDEX idx_processing_customer_id ON processing(customer_id);
CREATE INDEX idx_processing_status ON processing(status);
CREATE INDEX idx_processing_type ON processing(processing_type);
CREATE INDEX idx_processing_created_at ON processing(created_at);
CREATE INDEX idx_processing_started_at ON processing(started_at);
CREATE INDEX idx_processing_priority ON processing(priority);
CREATE INDEX idx_processing_article_id ON processing(article_id);
CREATE INDEX idx_processing_preview_id ON processing(preview_id);

-- Enable RLS
ALTER TABLE processing ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own processing" 
  ON processing FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own processing" 
  ON processing FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own processing" 
  ON processing FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own processing" 
  ON processing FOR DELETE 
  USING (auth.uid() = user_id);

-- Admin policy for system access
CREATE POLICY "System can manage all processing" 
  ON processing FOR ALL 
  USING (EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  ));

-- Add realtime for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE processing;
ALTER TABLE processing REPLICA IDENTITY FULL;

-- Create trigger for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_processing_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_processing_updated_at
  BEFORE UPDATE ON processing
  FOR EACH ROW
  EXECUTE FUNCTION update_processing_updated_at();

-- Function to calculate processing duration
CREATE OR REPLACE FUNCTION calculate_processing_duration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.completed_at IS NOT NULL AND NEW.started_at IS NOT NULL THEN
    NEW.processing_duration_ms = EXTRACT(EPOCH FROM (NEW.completed_at - NEW.started_at)) * 1000;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER calculate_processing_duration_trigger
  BEFORE UPDATE ON processing
  FOR EACH ROW
  EXECUTE FUNCTION calculate_processing_duration();

-- Function to automatically cleanup old processing records (older than 90 days)
CREATE OR REPLACE FUNCTION cleanup_old_processing_records()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM processing 
  WHERE created_at < NOW() - INTERVAL '90 days'
  AND status IN ('completed', 'failed', 'cancelled');
END;
$$;

-- Function to get processing statistics
CREATE OR REPLACE FUNCTION get_processing_stats(p_user_id UUID)
RETURNS TABLE(
  total_processing INTEGER,
  pending_count INTEGER,
  processing_count INTEGER,
  completed_count INTEGER,
  failed_count INTEGER,
  avg_duration_ms INTEGER,
  success_rate DECIMAL(5,2)
) 
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_processing,
    COUNT(*) FILTER (WHERE status = 'pending')::INTEGER as pending_count,
    COUNT(*) FILTER (WHERE status = 'processing')::INTEGER as processing_count,
    COUNT(*) FILTER (WHERE status = 'completed')::INTEGER as completed_count,
    COUNT(*) FILTER (WHERE status = 'failed')::INTEGER as failed_count,
    AVG(processing_duration_ms) FILTER (WHERE processing_duration_ms IS NOT NULL)::INTEGER as avg_duration_ms,
    ROUND(
      (COUNT(*) FILTER (WHERE status = 'completed')::DECIMAL / 
       NULLIF(COUNT(*) FILTER (WHERE status IN ('completed', 'failed')), 0)) * 100, 2
    ) as success_rate
  FROM processing 
  WHERE user_id = p_user_id;
END;
$$;

-- Function to get processing queue status
CREATE OR REPLACE FUNCTION get_processing_queue_status()
RETURNS TABLE(
  queue_position INTEGER,
  estimated_wait_time_minutes INTEGER,
  total_in_queue INTEGER,
  high_priority_count INTEGER
) 
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ROW_NUMBER() OVER (ORDER BY priority DESC, created_at ASC)::INTEGER as queue_position,
    (ROW_NUMBER() OVER (ORDER BY priority DESC, created_at ASC) * 2)::INTEGER as estimated_wait_time_minutes,
    COUNT(*) OVER ()::INTEGER as total_in_queue,
    COUNT(*) FILTER (WHERE priority >= 8) OVER ()::INTEGER as high_priority_count
  FROM processing 
  WHERE status = 'pending'
  ORDER BY priority DESC, created_at ASC;
END;
$$;

-- Insert some sample data for testing
INSERT INTO processing (
  user_id, customer_id, processing_type, status, priority, 
  progress_percentage, current_step, total_steps, current_step_number,
  started_at, created_at
) 
SELECT 
  c.user_id,
  c.id,
  'article_generation',
  'processing',
  5,
  75,
  'content_generation',
  4,
  3,
  NOW() - INTERVAL '10 minutes',
  NOW() - INTERVAL '15 minutes'
FROM customers c
LIMIT 5;

-- Create view for easy processing monitoring
CREATE OR REPLACE VIEW processing_monitor AS
SELECT 
  p.id,
  p.processing_type,
  p.status,
  p.progress_percentage,
  p.current_step,
  p.priority,
  p.started_at,
  p.estimated_completion,
  p.processing_duration_ms,
  p.error_message,
  p.retry_count,
  p.tokens_used,
  p.cost_usd,
  u.email as user_email,
  c.full_name as customer_name,
  a.title as article_title,
  ap.suggested_title as preview_title
FROM processing p
JOIN auth.users u ON p.user_id = u.id
JOIN customers c ON p.customer_id = c.id
LEFT JOIN articles a ON p.article_id = a.id
LEFT JOIN article_previews ap ON p.preview_id = ap.id
ORDER BY p.priority DESC, p.created_at ASC;

-- Grant permissions
GRANT SELECT ON processing_monitor TO authenticated;
GRANT ALL ON processing TO service_role; 