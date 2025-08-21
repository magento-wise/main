// YouTube Functionality Test Script
// Test the key components of the YouTube system

const testYouTubeFunctionality = async () => {
  console.log('🧪 Testing YouTube Functionality...');
  
  // Test 1: Check if server is running
  try {
    const response = await fetch('http://localhost:8080');
    console.log('✅ Server is running on port 8080');
  } catch (error) {
    console.log('❌ Server not accessible:', error.message);
    return;
  }
  
  // Test 2: Check Supabase connection
  try {
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(
      'https://kwoztrxlpqynyzsxutq.supabase.co',
      'your-anon-key'
    );
    
    // Test basic connection
    const { data, error } = await supabase.from('youtube_channels').select('count');
    if (error) {
      console.log('❌ Supabase connection failed:', error.message);
    } else {
      console.log('✅ Supabase connection successful');
    }
  } catch (error) {
    console.log('❌ Supabase client error:', error.message);
  }
  
  // Test 3: Check YouTube API keys
  try {
    const { data, error } = await supabase
      .from('youtube_api_keys_unified')
      .select('count')
      .eq('status', 'active');
    
    if (error) {
      console.log('❌ YouTube API keys query failed:', error.message);
    } else {
      console.log(`✅ Found ${data?.[0]?.count || 0} active YouTube API keys`);
    }
  } catch (error) {
    console.log('❌ YouTube API keys test failed:', error.message);
  }
  
  // Test 4: Check YouTube channels
  try {
    const { data, error } = await supabase
      .from('youtube_channels')
      .select('count');
    
    if (error) {
      console.log('❌ YouTube channels query failed:', error.message);
    } else {
      console.log(`✅ Found ${data?.[0]?.count || 0} YouTube channels`);
    }
  } catch (error) {
    console.log('❌ YouTube channels test failed:', error.message);
  }
  
  console.log('🎯 Test completed!');
};

// Run the test
testYouTubeFunctionality(); 