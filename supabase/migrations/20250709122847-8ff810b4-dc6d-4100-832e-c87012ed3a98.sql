-- Create table to track historical processing history per channel and time range
CREATE TABLE IF NOT EXISTS public.historical_processing_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  channel_id TEXT NOT NULL,
  channel_name TEXT NOT NULL,
  time_range TEXT NOT NULL, -- '1week', '1month', '3months', etc.
  time_range_label TEXT NOT NULL, -- 'Last Week', 'Last Month', etc.
  videos_processed INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed', -- 'completed', 'failed', 'processing'
  error_message TEXT,
  processing_started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  processing_completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.historical_processing_log ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own processing history"
ON public.historical_processing_log
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own processing history"
ON public.historical_processing_log
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own processing history"
ON public.historical_processing_log
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own processing history"
ON public.historical_processing_log
FOR DELETE
USING (auth.uid() = user_id);

-- Create indexes for efficient queries
CREATE INDEX idx_historical_processing_log_user_channel ON public.historical_processing_log(user_id, channel_id);
CREATE INDEX idx_historical_processing_log_status ON public.historical_processing_log(status);
CREATE INDEX idx_historical_processing_log_created_at ON public.historical_processing_log(created_at);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_historical_processing_log_updated_at
BEFORE UPDATE ON public.historical_processing_log
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();