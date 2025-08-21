-- Step-by-Step Cron Dashboard Fix
-- Run each section separately to avoid errors

-- STEP 1: Create the execution tracking table
CREATE TABLE IF NOT EXISTS public.cron_execution_log (
  id BIGSERIAL PRIMARY KEY,
  job_id BIGINT NOT NULL,
  job_name TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'running',
  return_message TEXT,
  duration_seconds INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- STEP 2: Create indexes
CREATE INDEX IF NOT EXISTS idx_cron_execution_log_job_id ON public.cron_execution_log(job_id);
CREATE INDEX IF NOT EXISTS idx_cron_execution_log_started_at ON public.cron_execution_log(started_at DESC);

-- STEP 3: Verify table creation
SELECT 'TABLE CREATED SUCCESSFULLY' as status,
       COUNT(*) as column_count
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'cron_execution_log';

-- STEP 4: Show table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'cron_execution_log'
ORDER BY ordinal_position;
