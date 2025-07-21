-- Create job queue system tables

-- Job types enum
CREATE TYPE job_status AS ENUM ('pending', 'running', 'completed', 'failed', 'cancelled', 'scheduled');
CREATE TYPE job_priority AS ENUM ('low', 'normal', 'high', 'critical');

-- Scheduled jobs table (one-time jobs)
CREATE TABLE public.scheduled_jobs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  customer_id UUID,
  job_type TEXT NOT NULL, -- 'youtube_monitor', 'process_content', 'publish_article', etc.
  job_data JSONB NOT NULL DEFAULT '{}',
  status job_status NOT NULL DEFAULT 'pending',
  priority job_priority NOT NULL DEFAULT 'normal',
  scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  max_retries INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Recurring jobs table (scheduled recurring tasks)
CREATE TABLE public.recurring_jobs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  customer_id UUID,
  job_type TEXT NOT NULL,
  job_data JSONB NOT NULL DEFAULT '{}',
  cron_schedule TEXT NOT NULL, -- '0 */2 * * *' for every 2 hours
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_run_at TIMESTAMP WITH TIME ZONE,
  next_run_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Job execution history
CREATE TABLE public.job_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id UUID, -- References scheduled_jobs or recurring_jobs
  job_type TEXT NOT NULL,
  user_id UUID NOT NULL,
  customer_id UUID,
  status job_status NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_ms INTEGER,
  error_message TEXT,
  result_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Agent hooks table (user-triggered actions)
CREATE TABLE public.agent_hooks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  customer_id UUID,
  hook_name TEXT NOT NULL, -- 'monitor_youtube', 'process_queue', 'publish_articles'
  display_name TEXT NOT NULL,
  description TEXT,
  hook_type TEXT NOT NULL, -- 'manual', 'webhook', 'scheduled'
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  last_triggered_at TIMESTAMP WITH TIME ZONE,
  trigger_count INTEGER NOT NULL DEFAULT 0,
  config JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.scheduled_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_hooks ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can manage their own scheduled jobs" ON public.scheduled_jobs
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own recurring jobs" ON public.recurring_jobs
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own job history" ON public.job_history
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert job history" ON public.job_history
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can manage their own agent hooks" ON public.agent_hooks
  FOR ALL USING (auth.uid() = user_id);

-- Admin policies
CREATE POLICY "Admin can manage all jobs" ON public.scheduled_jobs
  FOR ALL USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()));

CREATE POLICY "Admin can manage all recurring jobs" ON public.recurring_jobs
  FOR ALL USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()));

CREATE POLICY "Admin can view all job history" ON public.job_history
  FOR ALL USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()));

-- Create indexes for performance
CREATE INDEX idx_scheduled_jobs_status ON public.scheduled_jobs(status);
CREATE INDEX idx_scheduled_jobs_scheduled_for ON public.scheduled_jobs(scheduled_for);
CREATE INDEX idx_scheduled_jobs_user_id ON public.scheduled_jobs(user_id);

CREATE INDEX idx_recurring_jobs_next_run ON public.recurring_jobs(next_run_at);
CREATE INDEX idx_recurring_jobs_active ON public.recurring_jobs(is_active);

CREATE INDEX idx_job_history_job_type ON public.job_history(job_type);
CREATE INDEX idx_job_history_created_at ON public.job_history(created_at);

-- Create update triggers
CREATE TRIGGER update_scheduled_jobs_updated_at
  BEFORE UPDATE ON public.scheduled_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_recurring_jobs_updated_at
  BEFORE UPDATE ON public.recurring_jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_agent_hooks_updated_at
  BEFORE UPDATE ON public.agent_hooks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();