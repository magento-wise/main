import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkActualKeys() {
  try {
    console.log('🔍 Checking what\'s actually in youtube_api_keys table...');
    
    // Get all records without any filters
    const { data: allKeys, error: allError } = await supabase
      .from('youtube_api_keys')
      .select('*')
      .limit(20);
    
    if (allError) {
      console.error('❌ Error accessing youtube_api_keys:', allError.message);
      return;
    }
    
    console.log(`📊 Found ${allKeys?.length || 0} total records in youtube_api_keys`);
    
    if (allKeys && allKeys.length > 0) {
      console.log('\n📋 Sample records:');
      allKeys.forEach((key, index) => {
        console.log(`${index + 1}. ID: ${key.id}`);
        console.log(`   API Key: ${key.api_key?.substring(0, 15)}...`);
        console.log(`   Status: ${key.status}`);
        console.log(`   Priority: ${key.priority}`);
        console.log(`   Quota Used: ${key.daily_quota_used}/${key.daily_quota_limit}`);
        console.log(`   Created: ${key.created_at}`);
        console.log('');
      });
      
      // Check status distribution
      const statusCounts = allKeys.reduce((acc, key) => {
        acc[key.status] = (acc[key.status] || 0) + 1;
        return acc;
      }, {});
      
      console.log('📊 Status distribution:');
      Object.entries(statusCounts).forEach(([status, count]) => {
        console.log(`  - ${status}: ${count}`);
      });
    }
    
    // Check if there are any keys with different status values
    console.log('\n🔧 Testing different status values...');
    
    const statusValues = ['active', 'inactive', 'enabled', 'disabled', 'valid', 'invalid', 'true', 'false', '1', '0'];
    
    for (const status of statusValues) {
      try {
        const { data: statusKeys, error: statusError } = await supabase
          .from('youtube_api_keys')
          .select('id, status')
          .eq('status', status)
          .limit(5);
        
        if (!statusError && statusKeys && statusKeys.length > 0) {
          console.log(`✅ Found ${statusKeys.length} keys with status '${status}'`);
        }
      } catch (err) {
        // Ignore errors for invalid status values
      }
    }
    
    // Check if keys exist without status filter
    console.log('\n🔧 Checking keys without status filter...');
    const { data: anyKeys, error: anyError } = await supabase
      .from('youtube_api_keys')
      .select('id, api_key, status')
      .limit(10);
    
    if (anyError) {
      console.error('❌ Error getting any keys:', anyError.message);
    } else if (anyKeys && anyKeys.length > 0) {
      console.log(`✅ Found ${anyKeys.length} keys (no status filter)`);
      anyKeys.forEach((key, index) => {
        console.log(`${index + 1}. Status: '${key.status}', Key: ${key.api_key?.substring(0, 15)}...`);
      });
    } else {
      console.log('⚠️ No keys found even without status filter');
    }
    
  } catch (error) {
    console.error('❌ Error in checkActualKeys:', error);
  }
}

checkActualKeys(); 