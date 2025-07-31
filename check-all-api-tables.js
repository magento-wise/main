import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAllApiTables() {
  try {
    console.log('🔍 Checking all possible API key tables...');
    
    // List of possible API key tables
    const tables = [
      'youtube_api_keys',
      'platform_api_keys',
      'api_keys',
      'external_api_keys',
      'user_api_keys',
      'system_api_keys',
      'keys',
      'api_key_management'
    ];
    
    for (const table of tables) {
      console.log(`\n📋 Checking ${table} table...`);
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .limit(5);
        
        if (error) {
          console.log(`❌ ${table}: ${error.message}`);
        } else {
          console.log(`✅ ${table}: Found ${data?.length || 0} records`);
          if (data && data.length > 0) {
            console.log(`   Sample record keys: ${Object.keys(data[0]).join(', ')}`);
            if (data[0].api_key) {
              console.log(`   Sample API key: ${data[0].api_key.substring(0, 15)}...`);
            }
          }
        }
      } catch (err) {
        console.log(`❌ ${table}: Table doesn't exist or access denied`);
      }
    }
    
    // Check if there are any tables with "youtube" in the name
    console.log('\n🔧 Checking for tables with "youtube" in name...');
    try {
      const { data: tables, error: tablesError } = await supabase
        .from('information_schema.tables')
        .select('table_name')
        .ilike('table_name', '%youtube%');
      
      if (!tablesError && tables) {
        console.log('Tables with "youtube" in name:');
        tables.forEach(table => {
          console.log(`  - ${table.table_name}`);
        });
      }
    } catch (err) {
      console.log('❌ Cannot access information_schema');
    }
    
    // Check if there are any tables with "api" in the name
    console.log('\n🔧 Checking for tables with "api" in name...');
    try {
      const { data: apiTables, error: apiTablesError } = await supabase
        .from('information_schema.tables')
        .select('table_name')
        .ilike('table_name', '%api%');
      
      if (!apiTablesError && apiTables) {
        console.log('Tables with "api" in name:');
        apiTables.forEach(table => {
          console.log(`  - ${table.table_name}`);
        });
      }
    } catch (err) {
      console.log('❌ Cannot access information_schema');
    }
    
    console.log('\n💡 SUMMARY:');
    console.log('If you have 80 YouTube API keys, they might be:');
    console.log('1. In a different table name');
    console.log('2. Not yet inserted into the database');
    console.log('3. In a different database/schema');
    console.log('4. In a different environment (staging vs production)');
    
  } catch (error) {
    console.error('❌ Error in checkAllApiTables:', error);
  }
}

checkAllApiTables(); 