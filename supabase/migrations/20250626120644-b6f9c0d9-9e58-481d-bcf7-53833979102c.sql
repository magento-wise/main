
-- Create table for tracking article processing events
CREATE TABLE processing_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID REFERENCES articles(id),
  customer_id UUID NOT NULL,
  event_type TEXT NOT NULL, -- 'transcript_extracted', 'ai_processing', 'enhancement_started', 'publishing', 'completed'
  progress_percentage INTEGER DEFAULT 0,
  estimated_completion TIMESTAMP WITH TIME ZONE,
  event_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add indexes for better query performance
CREATE INDEX idx_processing_events_article_id ON processing_events(article_id);
CREATE INDEX idx_processing_events_customer_id ON processing_events(customer_id);
CREATE INDEX idx_processing_events_created_at ON processing_events(created_at);

-- Enable RLS for security
ALTER TABLE processing_events ENABLE ROW LEVEL SECURITY;

-- Create policy for customers to see their own events
CREATE POLICY "Users can view their own processing events" 
  ON processing_events 
  FOR SELECT 
  USING (auth.uid() IN (SELECT user_id FROM customers WHERE id = customer_id));

-- Add realtime for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE processing_events;
ALTER TABLE processing_events REPLICA IDENTITY FULL;

-- Function to automatically cleanup old events (older than 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_processing_events()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM processing_events 
  WHERE created_at < NOW() - INTERVAL '30 days';
END;
$$;

-- Schedule cleanup function (this would typically be handled by a cron job)
-- For now, we'll add a trigger to clean up periodically
CREATE OR REPLACE FUNCTION trigger_cleanup_old_events()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- Only run cleanup 1% of the time to avoid performance issues
  IF random() < 0.01 THEN
    PERFORM cleanup_old_processing_events();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER cleanup_trigger
  AFTER INSERT ON processing_events
  EXECUTE FUNCTION trigger_cleanup_old_events();
