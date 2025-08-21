// Test Deployed Functions
// This script tests if the deployed YouTube monitoring functions are working

const SUPABASE_URL = 'https://vlqrmcmgcspcpwubvhwi.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'your-anon-key';

async function testYouTubeMonitor() {
  console.log('🧪 Testing YouTube Monitor Function...');
  
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/youtube-monitor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        test: true,
        channelId: 'test-channel',
        customerId: 'test-customer',
        userId: 'test-user'
      })
    });
    
    const result = await response.json();
    console.log('✅ YouTube Monitor Response:', result);
    
    if (result.success) {
      console.log('✅ YouTube monitoring function is working!');
    } else {
      console.log('❌ Function returned error:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Error testing YouTube monitor:', error);
  }
}

async function testScheduler() {
  console.log('\n🧪 Testing Scheduler Function...');
  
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
    console.log('✅ Scheduler Response:', result);
    
    if (result.success) {
      console.log('✅ Scheduler function is working!');
    } else {
      console.log('❌ Scheduler returned error:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Error testing scheduler:', error);
  }
}

async function runTests() {
  console.log('🚀 Testing Deployed Functions...\n');
  
  await testYouTubeMonitor();
  await testScheduler();
  
  console.log('\n🎉 Testing complete!');
  console.log('\n📋 Next Steps:');
  console.log('1. Check the Supabase dashboard for function logs');
  console.log('2. Run the database fixes: fix-youtube-new-suggestions.sql');
  console.log('3. Monitor for new suggestions in the app');
  console.log('4. Check if YouTube channels are being monitored');
}

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runTests().catch(console.error);
}

export { testYouTubeMonitor, testScheduler }; 