import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function addTestApiKeys() {
  try {
    console.log('🔧 Adding test YouTube API keys to platform_api_keys table...');
    
    // Test YouTube API keys (these are example keys - you'll need real ones)
    const testKeys = [
      {
        provider: 'youtube',
        api_key: 'AIzaSyBtestkey123456789012345678901234567890', // Replace with real key
        status: 'active',
        priority: 1,
        daily_quota_limit: 10000,
        daily_quota_used: 0,
        error_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        provider: 'youtube',
        api_key: 'AIzaSyCtestkey123456789012345678901234567890', // Replace with real key
        status: 'active',
        priority: 2,
        daily_quota_limit: 10000,
        daily_quota_used: 0,
        error_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];
    
    console.log('⚠️ NOTE: These are test keys. You need to replace them with real YouTube API keys!');
    console.log('📝 To get real YouTube API keys:');
    console.log('1. Go to https://console.cloud.google.com/');
    console.log('2. Create a new project or select existing one');
    console.log('3. Enable YouTube Data API v3');
    console.log('4. Create credentials (API Key)');
    console.log('5. Copy the API key and replace the test keys above');
    
    // Check if keys already exist
    const { data: existingKeys, error: checkError } = await supabase
      .from('platform_api_keys')
      .select('id, provider, api_key')
      .eq('provider', 'youtube');
    
    if (checkError) {
      console.error('❌ Error checking existing keys:', checkError.message);
      return;
    }
    
    if (existingKeys && existingKeys.length > 0) {
      console.log(`✅ Found ${existingKeys.length} existing YouTube API keys`);
      console.log('Sample existing key:', existingKeys[0].api_key.substring(0, 15) + '...');
      return;
    }
    
    console.log('📝 Adding test keys to platform_api_keys table...');
    
    const { data: insertedKeys, error: insertError } = await supabase
      .from('platform_api_keys')
      .insert(testKeys)
      .select();
    
    if (insertError) {
      console.error('❌ Error inserting test keys:', insertError.message);
      return;
    }
    
    console.log(`✅ Successfully added ${insertedKeys?.length || 0} test YouTube API keys`);
    console.log('🔑 Test keys added (replace with real keys):');
    insertedKeys?.forEach((key, index) => {
      console.log(`${index + 1}. ${key.api_key.substring(0, 15)}...`);
    });
    
    console.log('\n⚠️ IMPORTANT:');
    console.log('- Replace the test keys with real YouTube API keys');
    console.log('- Real keys should start with "AIza" and be 39 characters long');
    console.log('- Test the keys before using them in production');
    
  } catch (error) {
    console.error('❌ Error in addTestApiKeys:', error);
  }
}

addTestApiKeys(); 