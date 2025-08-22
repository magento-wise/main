// Diagnose the 500 errors from count-channel-videos function
// This script will check the YouTube API keys and test the function

const SUPABASE_URL = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

console.log('🔍 Diagnosing count-channel-videos 500 errors...\n');

// Step 1: Check YouTube API keys in database
async function checkYouTubeApiKeys() {
  console.log('📋 Step 1: Checking YouTube API keys configuration...');
  
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/youtube_api_keys?select=*`, {
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const keys = await response.json();
      console.log(`✅ Found ${keys.length} YouTube API key(s) in database:`);
      
      keys.forEach((key, index) => {
        console.log(`   ${index + 1}. Key ending in: ${key.api_key ? key.api_key.slice(-8) : 'NONE'}`);
        console.log(`      Active: ${key.is_active}`);
        console.log(`      Created: ${key.created_at}`);
        console.log(`      Quota Used: ${key.quota_used || 0}/${key.daily_quota || 0}`);
      });
      
      const activeKeys = keys.filter(k => k.is_active && k.api_key);
      if (activeKeys.length === 0) {
        console.log('\n❌ PROBLEM: No active YouTube API keys found!');
        console.log('💡 SOLUTION: Add a valid YouTube API key to the youtube_api_keys table');
        return false;
      } else {
        console.log(`\n✅ Found ${activeKeys.length} active API key(s)`);
        return true;
      }
    } else {
      console.log(`❌ Failed to query youtube_api_keys table: ${response.status}`);
      const errorText = await response.text();
      console.log(`Error: ${errorText}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ Error checking API keys: ${error.message}`);
    return false;
  }
}

// Step 2: Check table structure
async function checkTableStructure() {
  console.log('\n📋 Step 2: Checking youtube_api_keys table structure...');
  
  try {
    // Try to get the table structure by querying with select
    const response = await fetch(`${SUPABASE_URL}/rest/v1/youtube_api_keys?select=*&limit=1`, {
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ youtube_api_keys table exists and is accessible');
      
      if (result.length > 0) {
        const sampleKey = result[0];
        console.log('📊 Table columns found:');
        Object.keys(sampleKey).forEach(column => {
          console.log(`   - ${column}: ${typeof sampleKey[column]} (${sampleKey[column] === null ? 'null' : 'has value'})`);
        });
      } else {
        console.log('⚠️  Table is empty - no API keys configured');
      }
      
      return true;
    } else {
      console.log(`❌ Table access failed: ${response.status}`);
      
      if (response.status === 401) {
        console.log('💡 Authentication issue - check SUPABASE_ANON_KEY');
      } else if (response.status === 404) {
        console.log('💡 Table does not exist - needs to be created');
      }
      
      return false;
    }
  } catch (error) {
    console.log(`❌ Error checking table structure: ${error.message}`);
    return false;
  }
}

// Step 3: Test the count-channel-videos function directly
async function testCountChannelVideos() {
  console.log('\n📋 Step 3: Testing count-channel-videos function...');
  
  // Get a test channel from the database first
  try {
    const channelsResponse = await fetch(`${SUPABASE_URL}/rest/v1/youtube_channels?select=channel_id,channel_name,user_id&limit=1`, {
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (!channelsResponse.ok) {
      console.log('❌ Cannot get test channel from database');
      return false;
    }
    
    const channels = await channelsResponse.json();
    if (channels.length === 0) {
      console.log('❌ No channels found in database to test with');
      return false;
    }
    
    const testChannel = channels[0];
    console.log(`🎬 Testing with channel: ${testChannel.channel_name} (${testChannel.channel_id})`);
    
    // Now test the count-channel-videos function
    const testPayload = {
      channel_id: testChannel.channel_id,
      channel_name: testChannel.channel_name,
      user_id: testChannel.user_id,
      time_range_days: 30
    };
    
    console.log('📞 Calling count-channel-videos function...');
    
    const response = await fetch(`${SUPABASE_URL}/functions/v1/count-channel-videos`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testPayload)
    });
    
    console.log(`📊 Response status: ${response.status}`);
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Function executed successfully!');
      console.log('📋 Result summary:');
      console.log(`   - Total videos: ${result.data?.total_videos || 'N/A'}`);
      console.log(`   - Filtered videos: ${result.data?.filtered_videos || 'N/A'}`);
      console.log(`   - Videos with transcripts: ${result.data?.videos_with_transcripts || 'N/A'}`);
      return true;
    } else {
      const errorText = await response.text();
      console.log(`❌ Function failed with status ${response.status}`);
      console.log(`Error response: ${errorText}`);
      
      // Analyze the error
      if (response.status === 500) {
        console.log('\n🔍 ANALYSIS: 500 Internal Server Error');
        
        if (errorText.includes('YOUTUBE_API_KEY_MISSING')) {
          console.log('💡 ROOT CAUSE: No YouTube API keys configured');
          console.log('🛠️  SOLUTION: Add YouTube API keys to youtube_api_keys table');
        } else if (errorText.includes('API key')) {
          console.log('💡 ROOT CAUSE: YouTube API key issue');
          console.log('🛠️  SOLUTION: Check/update YouTube API keys');
        } else if (errorText.includes('quota')) {
          console.log('💡 ROOT CAUSE: YouTube API quota exceeded');
          console.log('🛠️  SOLUTION: Wait for quota reset or add more API keys');
        } else {
          console.log('💡 ROOT CAUSE: Unknown internal error');
          console.log('🛠️  SOLUTION: Check Edge Function logs in Supabase dashboard');
        }
      } else if (response.status === 503) {
        console.log('\n🔍 ANALYSIS: 503 Service Unavailable');
        console.log('💡 ROOT CAUSE: YouTube API service not configured');
        console.log('🛠️  SOLUTION: Configure YouTube API keys');
      } else if (response.status === 429) {
        console.log('\n🔍 ANALYSIS: 429 Too Many Requests');
        console.log('💡 ROOT CAUSE: YouTube API quota exceeded');
        console.log('🛠️  SOLUTION: Wait for quota reset');
      }
      
      return false;
    }
    
  } catch (error) {
    console.log(`❌ Error testing function: ${error.message}`);
    return false;
  }
}

// Step 4: Provide solution recommendations
async function provideSolutions() {
  console.log('\n🛠️  SOLUTION RECOMMENDATIONS:');
  console.log('');
  console.log('1. 📋 ADD YOUTUBE API KEY:');
  console.log('   Run this SQL in Supabase SQL Editor:');
  console.log('   ```sql');
  console.log(`   INSERT INTO youtube_api_keys (api_key, is_active, daily_quota, quota_used)`);
  console.log(`   VALUES ('YOUR_YOUTUBE_API_KEY_HERE', true, 10000, 0);`);
  console.log('   ```');
  console.log('');
  console.log('2. 🔑 GET YOUTUBE API KEY:');
  console.log('   - Go to https://console.cloud.google.com/');
  console.log('   - Create/select a project');
  console.log('   - Enable YouTube Data API v3');
  console.log('   - Create credentials (API key)');
  console.log('   - Copy the API key and use it in step 1');
  console.log('');
  console.log('3. 🔍 CHECK CURRENT KEYS:');
  console.log('   Query: SELECT * FROM youtube_api_keys;');
  console.log('');
  console.log('4. ✅ VERIFY FIX:');
  console.log('   After adding the key, test the /channels page again');
  console.log('   The "Process 3 Videos" button should work without 500 errors');
}

// Run all diagnostic steps
async function runDiagnosis() {
  console.log('🚀 Starting comprehensive diagnosis...\n');
  
  const step1Success = await checkYouTubeApiKeys();
  const step2Success = await checkTableStructure();
  const step3Success = await testCountChannelVideos();
  
  console.log('\n📊 DIAGNOSIS SUMMARY:');
  console.log(`   Step 1 - API Keys Check: ${step1Success ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   Step 2 - Table Structure: ${step2Success ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   Step 3 - Function Test: ${step3Success ? '✅ PASS' : '❌ FAIL'}`);
  
  if (!step1Success || !step3Success) {
    await provideSolutions();
  } else {
    console.log('\n🎉 All tests passed! The 500 errors should be resolved.');
  }
}

// Execute the diagnosis
runDiagnosis().catch(error => {
  console.error('\n💥 Diagnosis failed:', error);
});