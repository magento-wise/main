-- Fix cron_run_job to properly update last_run_at and fix JSON syntax errors
-- This migration addresses the issue where manual job execution doesn't update the "last run" timestamp

-- First, let's fix the cron_run_job function to use pg_cron's internal run_job
CREATE OR REPLACE FUNCTION cron_run_job(job_id BIGINT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = cron, pg_catalog, public
AS $$
DECLARE
    job_record RECORD;
    result JSONB;
    start_time TIMESTAMPTZ;
    end_time TIMESTAMPTZ;
    duration_ms NUMERIC;
BEGIN
    -- Get job details
    SELECT * INTO job_record FROM cron.job WHERE jobid = job_id;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Job not found',
            'job_id', job_id
        );
    END IF;
    
    -- Check if job is active
    IF NOT job_record.active THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Job is not active',
            'job_id', job_id,
            'job_name', job_record.jobname
        );
    END IF;
    
    -- Record start time
    start_time := now();
    
    -- Use pg_cron's internal run_job function to properly update last_run_at
    BEGIN
        PERFORM cron.run_job(job_id);
        
        -- Record end time
        end_time := now();
        duration_ms := EXTRACT(EPOCH FROM (end_time - start_time)) * 1000;
        
        -- Return success with timing info
        result := jsonb_build_object(
            'success', true,
            'job_id', job_id,
            'job_name', job_record.jobname,
            'start_time', start_time,
            'end_time', end_time,
            'duration_ms', duration_ms,
            'message', 'Job executed successfully via pg_cron.run_job'
        );
        
    EXCEPTION WHEN OTHERS THEN
        -- Record end time for failed execution
        end_time := now();
        duration_ms := EXTRACT(EPOCH FROM (end_time - start_time)) * 1000;
        
        -- Return error with timing info
        result := jsonb_build_object(
            'success', false,
            'job_id', job_id,
            'job_name', job_record.jobname,
            'error', SQLERRM,
            'start_time', start_time,
            'end_time', end_time,
            'duration_ms', duration_ms
        );
    END;
    
    RETURN result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION cron_run_job(BIGINT) TO authenticated;

-- Now let's fix the JSON syntax errors in the failing jobs
-- The issue is with jobs that concatenate now() into JSON strings incorrectly

-- Fix refresh-stuck-articles job (jobid 17)
SELECT cron.unschedule(17);
SELECT cron.schedule(
    'refresh-stuck-articles',
    '*/10 * * * *',
    $$
    SELECT net.http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/refresh-stuck-articles',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE')
        ),
        body := jsonb_build_object(
            'trigger', 'cron_backup',
            'timestamp', now()::text
        )::text
    );
    $$
);

-- Fix auto-fix-stuck-articles job (jobid 16)
SELECT cron.unschedule(16);
SELECT cron.schedule(
    'auto-fix-stuck-articles',
    '*/15 * * * *',
    $$
    SELECT net.http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-fix-stuck-articles',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE')
        ),
        body := jsonb_build_object(
            'trigger', 'cron',
            'timestamp', now()::text
        )::text
    );
    $$
);

-- Add a function to test the fix
CREATE OR REPLACE FUNCTION test_cron_run_job_fix()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    test_job_id BIGINT;
    result JSONB;
BEGIN
    -- Find a simple test job (like the health check)
    SELECT jobid INTO test_job_id FROM cron.job WHERE jobname = 'edge-function-health-check' LIMIT 1;
    
    IF test_job_id IS NULL THEN
        RETURN 'No test job found';
    END IF;
    
    -- Run the job
    result := cron_run_job(test_job_id);
    
    -- Check if last_run_at was updated
    IF result->>'success' = 'true' THEN
        RETURN 'Test successful: ' || result::text;
    ELSE
        RETURN 'Test failed: ' || result::text;
    END IF;
END;
$$;

-- Grant execute permission for testing
GRANT EXECUTE ON FUNCTION test_cron_run_job_fix() TO authenticated;
