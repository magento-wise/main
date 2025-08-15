// Script to run the cron history fix
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

// Supabase credentials from the project
const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function runCronFix() {
  console.log('🔧 Running cron history fix...');
  
  try {
    // Read the SQL file
    const sqlContent = fs.readFileSync('fix-cron-history.sql', 'utf8');
    
    // Split into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📝 Found ${statements.length} SQL statements to execute`);
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      console.log(`\n${i + 1}/${statements.length}: Executing statement...`);
      
      try {
        const { data, error } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (error) {
          console.error(`❌ Error executing statement ${i + 1}:`, error);
        } else {
          console.log(`✅ Statement ${i + 1} executed successfully`);
        }
      } catch (err) {
        console.error(`❌ Exception in statement ${i + 1}:`, err.message);
      }
    }
    
    console.log('\n🎉 Cron history fix completed!');
    
    // Test the fix
    console.log('\n🧪 Testing the fix...');
    
    // Test get_cron_history function
    const { data: history, error: historyError } = await supabase.rpc('get_cron_history', { job_id: 1 });
    
    if (historyError) {
      console.error('❌ get_cron_history still not working:', historyError);
    } else {
      console.log('✅ get_cron_history function now works!');
      console.log('📊 History entries found:', history?.length || 0);
    }
    
    // Test cron.job_run table access
    const { data: jobRuns, error: jobRunsError } = await supabase
      .from('cron.job_run')
      .select('*')
      .limit(5);
    
    if (jobRunsError) {
      console.error('❌ cron.job_run table still not accessible:', jobRunsError);
    } else {
      console.log('✅ cron.job_run table now accessible!');
      console.log('📊 Job runs found:', jobRuns?.length || 0);
    }
    
  } catch (error) {
    console.error('❌ General error:', error);
  }
}

runCronFix();
