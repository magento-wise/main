// Test script to check cron access
import { createClient } from '@supabase/supabase-js';

// Supabase credentials from the project
const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testCronAccess() {
  console.log('🔍 Testing cron access...');
  
  try {
    // Test 1: Check if get_active_cron_jobs function exists
    console.log('\n1. Testing get_active_cron_jobs function...');
    const { data: jobs, error: jobsError } = await supabase.rpc('get_active_cron_jobs');
    
    if (jobsError) {
      console.error('❌ Error calling get_active_cron_jobs:', jobsError);
    } else {
      console.log('✅ get_active_cron_jobs function works');
      console.log('📊 Jobs found:', jobs?.length || 0);
      if (jobs && jobs.length > 0) {
        console.log('📋 First job details:', jobs[0]);
      }
    }
    
    // Test 2: Check if cron.job_run table exists and has data
    console.log('\n2. Testing cron.job_run table access...');
    const { data: jobRuns, error: jobRunsError } = await supabase
      .from('cron.job_run')
      .select('*')
      .limit(5);
    
    if (jobRunsError) {
      console.error('❌ Error accessing cron.job_run table:', jobRunsError);
    } else {
      console.log('✅ cron.job_run table accessible');
      console.log('📊 Job runs found:', jobRuns?.length || 0);
      if (jobRuns && jobRuns.length > 0) {
        console.log('📋 Recent job run:', jobRuns[0]);
      } else {
        console.log('⚠️  No job runs found - jobs may not be executing');
      }
    }
    
    // Test 3: Check if get_cron_history function exists with parameter
    console.log('\n3. Testing get_cron_history function with job_id parameter...');
    const { data: history, error: historyError } = await supabase.rpc('get_cron_history', { job_id: 1 });
    
    if (historyError) {
      console.error('❌ Error calling get_cron_history with job_id:', historyError);
    } else {
      console.log('✅ get_cron_history function works with job_id parameter');
      console.log('📊 History entries found:', history?.length || 0);
      if (history && history.length > 0) {
        console.log('📋 Recent history entry:', history[0]);
      }
    }
    
    // Test 4: Check if run_cron_job function exists
    console.log('\n4. Testing run_cron_job function...');
    const { data: runResult, error: runError } = await supabase.rpc('run_cron_job', { job_id: 1 });
    
    if (runError) {
      console.error('❌ Error calling run_cron_job:', runError);
    } else {
      console.log('✅ run_cron_job function works');
      console.log('📊 Run result:', runResult);
    }
    
    // Test 5: Check pg_cron extension status
    console.log('\n5. Testing pg_cron extension status...');
    const { data: extensionStatus, error: extensionError } = await supabase
      .from('pg_extension')
      .select('extname, extversion')
      .eq('extname', 'pg_cron');
    
    if (extensionError) {
      console.error('❌ Error checking pg_cron extension:', extensionError);
    } else {
      console.log('✅ pg_cron extension check completed');
      console.log('📊 Extension status:', extensionStatus);
    }
    
  } catch (error) {
    console.error('❌ General error:', error);
  }
}

testCronAccess();
