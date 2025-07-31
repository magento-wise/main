import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testAllTables() {
  try {
    console.log('🔍 Testing all database tables...');
    
    // List of tables to test
    const tables = [
      'customers',
      'youtube_channels', 
      'article_previews',
      'articles',
      'content_queue',
      'platform_api_keys',
      'youtube_api_keys',
      'system_controls',
      'audit_log',
      'owner_config'
    ];
    
    for (const table of tables) {
      console.log(`\n📋 Testing ${table} table...`);
      try {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .limit(3);
        
        if (error) {
          console.error(`❌ Error fetching ${table}:`, error.message);
        } else {
          console.log(`✅ Found ${data?.length || 0} records in ${table}`);
          if (data && data.length > 0) {
            console.log('Sample data:', JSON.stringify(data[0], null, 2));
          }
        }
      } catch (err) {
        console.error(`❌ Exception for ${table}:`, err.message);
      }
    }
    
    // Test auth users (if possible)
    console.log('\n👥 Testing auth users...');
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) {
        console.error('❌ Error getting current user:', error.message);
      } else if (user) {
        console.log('✅ Current user found:', user.email);
        console.log('User ID:', user.id);
      } else {
        console.log('ℹ️ No current user (not authenticated)');
      }
    } catch (err) {
      console.error('❌ Exception getting user:', err.message);
    }
    
  } catch (error) {
    console.error('❌ Error in test:', error);
  }
}

testAllTables(); 