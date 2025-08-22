const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";

// The SQL fix script content
const cronFixSQL = `
-- Fix Cron Dashboard Last Run Issue
-- This script will fix the "last job never" problem by properly accessing cron execution data

-- Step 1: Create a better function that uses the native cron.job_run_details table
CREATE OR REPLACE FUNCTION public.get_all_cron_jobs_with_last_run()
RETURNS TABLE (
  jobid BIGINT,
  schedule TEXT,
  command TEXT,
  active BOOLEAN,
  last_run TIMESTAMP WITH TIME ZONE,
  last_run_status TEXT,
  duration_seconds INTEGER,
  next_run TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    j.jobid,
    j.schedule,
    j.command,
    j.active,
    -- Get the most recent run from cron.job_run_details
    COALESCE(
      (SELECT jrd.start_time 
       FROM cron.job_run_details jrd 
       WHERE jrd.jobid = j.jobid 
       ORDER BY jrd.start_time DESC 
       LIMIT 1), 
      NULL
    ) as last_run,
    -- Determine status based on return_message and errors
    CASE 
      WHEN EXISTS (
        SELECT 1 FROM cron.job_run_details jrd 
        WHERE jrd.jobid = j.jobid 
        ORDER BY jrd.start_time DESC 
        LIMIT 1
      ) THEN
        CASE 
          WHEN (SELECT jrd.return_message 
                FROM cron.job_run_details jrd 
                WHERE jrd.jobid = j.jobid 
                ORDER BY jrd.start_time DESC 
                LIMIT 1) IS NOT NULL 
               AND (SELECT jrd.return_message 
                    FROM cron.job_run_details jrd 
                    WHERE jrd.jobid = j.jobid 
                    ORDER BY jrd.start_time DESC 
                    LIMIT 1) != '' THEN 'succeeded'
          WHEN (SELECT jrd.errors 
                FROM cron.job_run_details jrd 
                WHERE jrd.jobid = j.jobid 
                ORDER BY jrd.start_time DESC 
                LIMIT 1) IS NOT NULL 
               AND (SELECT jrd.errors 
                    FROM cron.job_run_details jrd 
                    WHERE jrd.jobid = j.jobid 
                    ORDER BY jrd.start_time DESC 
                    LIMIT 1) != '' THEN 'failed'
          ELSE 'unknown'
        END
      ELSE 'never'
    END as last_run_status,
    -- Get duration from total_runtime
    COALESCE(
      (SELECT jrd.total_runtime 
       FROM cron.job_run_details jrd 
       WHERE jrd.jobid = j.jobid 
       ORDER BY jrd.start_time DESC 
       LIMIT 1), 
      0
    ) as duration_seconds,
    -- Calculate next run based on schedule (simplified)
    CASE 
      WHEN j.active THEN 
        COALESCE(
          (SELECT jrd.start_time + 
                  CASE 
                    WHEN j.schedule LIKE '%* * * *' THEN INTERVAL '1 minute'
                    WHEN j.schedule LIKE '%* * *' THEN INTERVAL '1 hour'
                    WHEN j.schedule LIKE '%* *' THEN INTERVAL '1 day'
                    WHEN j.schedule LIKE '%*' THEN INTERVAL '1 month'
                    ELSE INTERVAL '1 hour'
                  END
           FROM cron.job_run_details jrd 
           WHERE jrd.jobid = j.jobid 
           ORDER BY jrd.start_time DESC 
           LIMIT 1),
          NOW() + INTERVAL '1 hour'
        )
      ELSE NULL
    END as next_run
  FROM cron.job j
  ORDER BY j.jobid;
END;
$function$;

-- Step 2: Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO anon;

-- Step 3: Create a function to get detailed job statistics
CREATE OR REPLACE FUNCTION public.get_cron_job_statistics()
RETURNS TABLE (
  jobid BIGINT,
  jobname TEXT,
  total_runs BIGINT,
  successful_runs BIGINT,
  failed_runs BIGINT,
  last_run_time TIMESTAMP WITH TIME ZONE,
  average_duration NUMERIC,
  success_rate NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    j.jobid,
    j.jobname,
    COUNT(jrd.runid) as total_runs,
    COUNT(CASE WHEN jrd.return_message IS NOT NULL AND jrd.return_message != '' THEN 1 END) as successful_runs,
    COUNT(CASE WHEN jrd.errors IS NOT NULL AND jrd.errors != '' THEN 1 END) as failed_runs,
    MAX(jrd.start_time) as last_run_time,
    AVG(jrd.total_runtime) as average_duration,
    CASE 
      WHEN COUNT(jrd.runid) > 0 THEN 
        ROUND(
          (COUNT(CASE WHEN jrd.return_message IS NOT NULL AND jrd.return_message != '' THEN 1 END)::NUMERIC / COUNT(jrd.runid)::NUMERIC) * 100, 
          2
        )
      ELSE 0 
    END as success_rate
  FROM cron.job j
  LEFT JOIN cron.job_run_details jrd ON j.jobid = jrd.jobid
  GROUP BY j.jobid, j.jobname
  ORDER BY j.jobid;
END;
$function$;

-- Step 4: Grant execute permission for statistics function
GRANT EXECUTE ON FUNCTION public.get_cron_job_statistics() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cron_job_statistics() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_cron_job_statistics() TO anon;
`;

async function runCronFix() {
  console.log('🔄 Running Cron Dashboard Fix...');
  
  try {
    // First, let's test if we can access the database
    console.log('📡 Testing database connection...');
    
    const testResponse = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k'
      }
    });

    if (!testResponse.ok) {
      throw new Error(`Database connection failed: ${testResponse.status} ${testResponse.statusText}`);
    }

    console.log('✅ Database connection successful');

    // Now let's check current cron jobs
    console.log('🔍 Checking current cron jobs...');
    
    const jobsResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_active_cron_jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k'
      },
      body: JSON.stringify({})
    });

    if (jobsResponse.ok) {
      const jobs = await jobsResponse.json();
      console.log(`📊 Found ${jobs.length} cron jobs`);
      jobs.forEach(job => {
        console.log(`  - Job ${job.jobid}: ${job.jobname} (${job.schedule}) - Active: ${job.active}`);
      });
    } else {
      console.log('⚠️ Could not fetch current jobs, but continuing with fix...');
    }

    // Unfortunately, we can't execute DDL statements through the REST API
    // We need to use the SQL editor or create an edge function
    console.log('❌ Cannot execute DDL statements through REST API');
    console.log('📝 Please run the following SQL in your Supabase SQL Editor:');
    console.log('\n' + '='.repeat(80));
    console.log(cronFixSQL);
    console.log('='.repeat(80));
    
    console.log('\n🔧 Alternative: Creating edge function to run the fix...');
    
    // Create a simple edge function to run the fix
    const edgeFunctionCode = `
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const cronFixSQL = \`${cronFixSQL.replace(/`/g, '\\`')}\`

    const { data, error } = await supabaseClient.rpc('exec_sql', { sql: cronFixSQL })

    if (error) {
      return new Response(
        JSON.stringify({ error: error.message }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Cron dashboard fix applied successfully' }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
`;

    console.log('\n📁 Edge function code (save as supabase/functions/fix-cron-dashboard/index.ts):');
    console.log('\n' + '='.repeat(80));
    console.log(edgeFunctionCode);
    console.log('='.repeat(80));

    console.log('\n🚀 To apply the fix:');
    console.log('1. Copy the SQL above and run it in your Supabase SQL Editor');
    console.log('2. OR create the edge function and deploy it');
    console.log('3. Test the dashboard at /dev-tools/cron-dashboard');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

runCronFix();
