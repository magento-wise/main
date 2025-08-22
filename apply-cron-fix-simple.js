const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";

async function applyCronFix() {
  console.log('🔄 Applying Cron Dashboard Fix...');
  
  try {
    // First, let's check if the function already exists
    console.log('🔍 Checking current function status...');
    
    const testResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_all_cron_jobs_with_last_run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k'
      },
      body: JSON.stringify({})
    });

    if (testResponse.ok) {
      const testData = await testResponse.json();
      console.log(`✅ Function exists and returned ${testData.length} jobs`);
      
      // Check if any jobs have actual last run data
      const jobsWithLastRun = testData.filter(job => job.last_run !== null);
      const jobsWithNever = testData.filter(job => job.last_run_status === 'never');
      
      console.log(`📊 Analysis:`);
      console.log(`  - Total jobs: ${testData.length}`);
      console.log(`  - Jobs with last run data: ${jobsWithLastRun.length}`);
      console.log(`  - Jobs showing "never": ${jobsWithNever.length}`);
      
      if (jobsWithLastRun.length > 0) {
        console.log(`✅ Fix already applied! Found ${jobsWithLastRun.length} jobs with execution data`);
        console.log('📋 Sample jobs with last run:');
        jobsWithLastRun.slice(0, 3).forEach((job, index) => {
          console.log(`  ${index + 1}. Job ${job.jobid}: Last run ${job.last_run}, Status: ${job.last_run_status}`);
        });
        return;
      }
    }

    console.log('⚠️ Function needs to be updated or doesn\'t exist');
    console.log('📝 Since we cannot execute DDL through REST API, please:');
    console.log('');
    console.log('1. Go to your Supabase Dashboard');
    console.log('2. Navigate to SQL Editor');
    console.log('3. Run the following SQL:');
    console.log('');
    console.log('='.repeat(80));
    console.log(`
-- Fix Cron Dashboard Last Run Issue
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
    COALESCE(
      (SELECT jrd.start_time 
       FROM cron.job_run_details jrd 
       WHERE jrd.jobid = j.jobid 
       ORDER BY jrd.start_time DESC 
       LIMIT 1), 
      NULL
    ) as last_run,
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
    COALESCE(
      (SELECT jrd.total_runtime 
       FROM cron.job_run_details jrd 
       WHERE jrd.jobid = j.jobid 
       ORDER BY jrd.start_time DESC 
       LIMIT 1), 
      0
    ) as duration_seconds,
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

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO anon;
`);
    console.log('='.repeat(80));
    console.log('');
    console.log('4. After running the SQL, test the dashboard at /dev-tools/cron-dashboard');
    console.log('5. Jobs should now show actual "Last Run" times instead of "never"');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

applyCronFix();
