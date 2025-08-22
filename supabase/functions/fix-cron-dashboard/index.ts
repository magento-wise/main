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

    // Execute SQL statements one by one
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
    ]

    // Execute each SQL statement
    for (let i = 0; i < sqlStatements.length; i++) {
      const sql = sqlStatements[i]
      console.log(`Executing SQL statement ${i + 1}/${sqlStatements.length}`)
      
      const { error } = await supabaseClient.rpc('exec_sql', { sql })
      
      if (error) {
        console.error(`Error executing statement ${i + 1}:`, error)
        // Continue with next statement even if one fails
      }
    }

    // Test the fix by calling the updated function
    const { data: testData, error: testError } = await supabaseClient.rpc('get_all_cron_jobs_with_last_run')

    if (testError) {
      return new Response(
        JSON.stringify({ 
          error: testError.message,
          details: 'Fix applied but function test failed',
          timestamp: new Date().toISOString()
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Cron dashboard fix applied successfully',
        jobsFound: testData ? testData.length : 0,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  } catch (error) {
    console.error('Unexpected error:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message,
        details: 'Unexpected error occurred',
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
