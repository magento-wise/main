import { Client } from 'pg';

const client = new Client({
  host: 'aws-0-us-west-1.pooler.supabase.com',
  port: 6543,
  database: 'postgres',
  user: 'postgres.kwouztrxlpqynyzsxutq',
  password: '4515yyUU$%$%',
  ssl: {
    rejectUnauthorized: false
  }
});

async function applyCronFix() {
  try {
    console.log('🔌 Connecting to database...');
    await client.connect();
    console.log('✅ Connected to database');

    // SQL statements to execute
    const sqlStatements = [
      // Step 1: Create the main function
      `CREATE OR REPLACE FUNCTION public.get_all_cron_jobs_with_last_run()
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
$function$;`,

      // Step 2: Grant permissions for main function
      `GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO authenticated;`,
      `GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO service_role;`,
      `GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO anon;`,

      // Step 3: Create statistics function
      `CREATE OR REPLACE FUNCTION public.get_cron_job_statistics()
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
$function$;`,

      // Step 4: Grant permissions for statistics function
      `GRANT EXECUTE ON FUNCTION public.get_cron_job_statistics() TO authenticated;`,
      `GRANT EXECUTE ON FUNCTION public.get_cron_job_statistics() TO service_role;`,
      `GRANT EXECUTE ON FUNCTION public.get_cron_job_statistics() TO anon;`
    ];

    console.log('🔄 Applying cron dashboard fix...');

    // Execute each SQL statement
    for (let i = 0; i < sqlStatements.length; i++) {
      const sql = sqlStatements[i];
      console.log(`📝 Executing SQL statement ${i + 1}/${sqlStatements.length}`);
      
      try {
        await client.query(sql);
        console.log(`✅ Statement ${i + 1} executed successfully`);
      } catch (error) {
        console.error(`❌ Error executing statement ${i + 1}:`, error.message);
        // Continue with next statement
      }
    }

    // Test the fix
    console.log('🧪 Testing the fix...');
    const testResult = await client.query('SELECT * FROM public.get_all_cron_jobs_with_last_run() LIMIT 5');
    
    console.log('✅ Fix applied successfully!');
    console.log(`📊 Found ${testResult.rows.length} jobs with execution data`);
    
    if (testResult.rows.length > 0) {
      console.log('📋 Sample job data:');
      testResult.rows.forEach((job, index) => {
        console.log(`  Job ${index + 1}: ID ${job.jobid}, Last Run: ${job.last_run || 'never'}, Status: ${job.last_run_status}`);
      });
    }

    // Get statistics
    console.log('📈 Getting job statistics...');
    const statsResult = await client.query('SELECT * FROM public.get_cron_job_statistics() LIMIT 5');
    
    if (statsResult.rows.length > 0) {
      console.log('📊 Job statistics:');
      statsResult.rows.forEach((stat, index) => {
        console.log(`  Job ${index + 1}: ${stat.jobname} - Total: ${stat.total_runs}, Success: ${stat.successful_runs}, Failed: ${stat.failed_runs}, Success Rate: ${stat.success_rate}%`);
      });
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
    console.log('🔌 Database connection closed');
  }
}

applyCronFix();
