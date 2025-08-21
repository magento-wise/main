import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testApiTables() {
  try {
    console.log('🔍 Testing YouTube API key tables...');
    
    // Test youtube_api_keys table
    console.log('\n📋 Testing youtube_api_keys table...');
    try {
      const { data: youtubeKeys, error: youtubeError } = await supabase
        .from('youtube_api_keys')
        .select('*')
        .limit(5);
      
      if (youtubeError) {
        console.error('❌ Error accessing youtube_api_keys:', youtubeError.message);
      } else {
        console.log(`✅ Found ${youtubeKeys?.length || 0} keys in youtube_api_keys`);
        if (youtubeKeys && youtubeKeys.length > 0) {
          console.log('Sample youtube_api_keys data:', JSON.stringify(youtubeKeys[0], null, 2));
        }
      }
    } catch (err) {
      console.error('❌ Exception accessing youtube_api_keys:', err.message);
    }
    
    // Test platform_api_keys table (should not exist anymore)
    console.log('\n📋 Testing platform_api_keys table (should be removed)...');
    try {
      const { data: platformKeys, error: platformError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .limit(5);
      
      if (platformError) {
        console.log('✅ platform_api_keys table does not exist (as expected)');
      } else {
        console.log(`⚠️ Found ${platformKeys?.length || 0} keys in platform_api_keys (should be migrated to youtube_api_keys)`);
        if (platformKeys && platformKeys.length > 0) {
          console.log('Sample platform_api_keys data:', JSON.stringify(platformKeys[0], null, 2));
        }
      }
    } catch (err) {
      console.log('✅ platform_api_keys table does not exist (as expected)');
    }
    
    // Test customers table for YouTube keys
    console.log('\n📋 Testing customers table for YouTube keys...');
    try {
      const { data: customerKeys, error: customerError } = await supabase
        .from('customers')
        .select('id, user_id, youtube_api_key')
        .not('youtube_api_key', 'is', null)
        .neq('youtube_api_key', '')
        .limit(5);
      
      if (customerError) {
        console.error('❌ Error accessing customers table:', customerError.message);
      } else {
        console.log(`✅ Found ${customerKeys?.length || 0} customers with YouTube keys`);
        if (customerKeys && customerKeys.length > 0) {
          console.log('Sample customer with YouTube key:', JSON.stringify(customerKeys[0], null, 2));
        }
      }
    } catch (err) {
      console.error('❌ Exception accessing customers table:', err.message);
    }
    
    // Summary
    console.log('\n📊 SUMMARY:');
    console.log('- youtube_api_keys: Checked');
    console.log('- platform_api_keys: Should not exist (migrated)');
    console.log('- customers.youtube_api_key: Checked');
    console.log('\n💡 RECOMMENDATION:');
    console.log('All functions should use youtube_api_keys table for consistency!');
    
  } catch (error) {
    console.error('❌ Error in test:', error);
  }
}

testApiTables(); 