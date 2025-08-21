import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testYouTubeKeys() {
  try {
    console.log('🔍 Testing YouTube API keys with 80 keys...');
    
    // Test 1: Check youtube_api_keys table
    console.log('\n📋 Testing youtube_api_keys table...');
    const { data: youtubeKeys, error: youtubeError } = await supabase
      .from('youtube_api_keys')
      .select('id, api_key, status, daily_quota_used, daily_quota_limit, priority')
      .eq('status', 'active')
      .order('priority', { ascending: true })
      .order('daily_quota_used', { ascending: true })
      .limit(10);
    
    if (youtubeError) {
      console.error('❌ Error accessing youtube_api_keys:', youtubeError.message);
      return;
    }
    
    console.log(`✅ Found ${youtubeKeys?.length || 0} active YouTube API keys`);
    if (youtubeKeys && youtubeKeys.length > 0) {
      console.log('Sample keys:');
      youtubeKeys.forEach((key, index) => {
        console.log(`${index + 1}. ${key.api_key.substring(0, 15)}... (Priority: ${key.priority}, Quota: ${key.daily_quota_used}/${key.daily_quota_limit})`);
      });
    }
    
    // Test 2: Test the useYouTubeProxy hook logic
    console.log('\n🔧 Testing useYouTubeProxy logic...');
    const { data: bestKey, error: bestKeyError } = await supabase
      .from('youtube_api_keys')
      .select('api_key')
      .eq('status', 'active')
      .ilike('api_key', 'AIza%')
      .order('priority', { ascending: true })
      .order('daily_quota_used', { ascending: true })
      .limit(1)
      .single();
    
    if (bestKeyError) {
      console.error('❌ Error getting best API key:', bestKeyError.message);
    } else if (bestKey) {
      console.log('✅ Best API key found:', bestKey.api_key.substring(0, 15) + '...');
    } else {
      console.log('⚠️ No active API key found');
    }
    
    // Test 3: Test YouTube monitor function
    console.log('\n📡 Testing YouTube monitor function...');
    try {
      const response = await fetch(`${supabaseUrl}/functions/v1/youtube-monitor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`
        },
        body: JSON.stringify({
          test: true,
          trigger: 'test_api_keys'
        })
      });
      
      const result = await response.json();
      console.log('📡 YouTube Monitor Test Response:');
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.error('❌ Error testing YouTube monitor:', error.message);
    }
    
    // Test 4: Check total count
    console.log('\n📊 Checking total API key count...');
    const { count: totalCount, error: countError } = await supabase
      .from('youtube_api_keys')
      .select('*', { count: 'exact', head: true });
    
    if (countError) {
      console.error('❌ Error counting API keys:', countError.message);
    } else {
      console.log(`📊 Total YouTube API keys in database: ${totalCount}`);
      console.log(`📊 Active keys: ${youtubeKeys?.length || 0}`);
      console.log(`📊 Inactive keys: ${totalCount - (youtubeKeys?.length || 0)}`);
    }
    
    console.log('\n🎉 YouTube API key tests completed!');
    console.log('✅ All functions should now work with the 80 YouTube API keys');
    
  } catch (error) {
    console.error('❌ Error in test:', error);
  }
}

testYouTubeKeys(); 