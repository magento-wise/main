// Test YouTube Monitoring Function
// This script tests if the YouTube monitoring function is accessible and working

const SUPABASE_URL = process.env.SUPABASE_URL || 'your-supabase-url';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'your-supabase-anon-key';

async function testYouTubeMonitoring() {
  console.log('🧪 Testing YouTube Monitoring Function...');
  
  try {
    // Test 1: Check if function is accessible
    console.log('1. Testing function accessibility...');
    
    const response = await fetch(`${SUPABASE_URL}/functions/v1/youtube-monitor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        test: true,
        channelId: 'test-channel-id',
        customerId: 'test-customer-id',
        userId: 'test-user-id'
      })
    });
    
    const result = await response.json();
    console.log('✅ Function response:', result);
    
    if (result.success) {
      console.log('✅ YouTube monitoring function is accessible');
    } else {
      console.log('❌ Function returned error:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Error testing YouTube monitoring:', error);
  }
}

// Test 2: Check scheduler function
async function testScheduler() {
  console.log('\n2. Testing scheduler function...');
  
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/schedule-youtube-monitor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        scheduled: true,
        trigger: 'test'
      })
    });
    
    const result = await response.json();
    console.log('✅ Scheduler response:', result);
    
  } catch (error) {
    console.error('❌ Error testing scheduler:', error);
  }
}

// Run tests
async function runTests() {
  await testYouTubeMonitoring();
  await testScheduler();
  console.log('\n🎉 Testing complete!');
}

// Only run if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { testYouTubeMonitoring, testScheduler }; 