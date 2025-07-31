// Manual YouTube Monitoring Trigger
// This script manually triggers the YouTube monitoring to generate new suggestions

const SUPABASE_URL = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY';

async function triggerYouTubeMonitoring() {
  console.log('🚀 Manually triggering YouTube monitoring...');
  
  try {
    // Trigger the scheduler function
    const response = await fetch(`${SUPABASE_URL}/functions/v1/schedule-youtube-monitor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        scheduled: false,
        trigger: 'manual_trigger',
        forceLatest: true
      })
    });
    
    const result = await response.json();
    console.log('✅ Scheduler Response:', result);
    
    if (result.success) {
      console.log('✅ YouTube monitoring triggered successfully!');
      console.log('📊 Results:', result);
      
      if (result.channelsProcessed > 0) {
        console.log(`✅ Processed ${result.channelsProcessed} channels`);
        console.log(`✅ Created ${result.previewsCreated} new previews`);
        console.log(`✅ Created ${result.articlesCreated} new articles`);
      } else {
        console.log('⚠️ No channels were processed');
      }
    } else {
      console.log('❌ Scheduler returned error:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Error triggering YouTube monitoring:', error);
  }
}

async function triggerPreviewMode() {
  console.log('\n📝 Triggering preview mode for all channels...');
  
  try {
    // Trigger preview mode for all channels
    const response = await fetch(`${SUPABASE_URL}/functions/v1/youtube-monitor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        previewMode: true,
        manual: true,
        forceLatest: true,
        customerId: 'your-customer-id', // Replace with actual customer ID
        userId: 'your-user-id' // Replace with actual user ID
      })
    });
    
    const result = await response.json();
    console.log('✅ Preview Mode Response:', result);
    
    if (result.success) {
      console.log('✅ Preview mode triggered successfully!');
      console.log(`✅ Created ${result.previewsCreated} new previews`);
    } else {
      console.log('❌ Preview mode returned error:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Error triggering preview mode:', error);
  }
}

async function checkCurrentPreviews() {
  console.log('\n🔍 Checking current previews in database...');
  
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/article_previews?select=id,status,created_at,video_title&status=eq.pending&order=created_at.desc&limit=5`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      }
    });
    
    const result = await response.json();
    console.log('📋 Current pending previews:', result);
    console.log(`📊 Found ${result.length} pending previews`);
    
  } catch (error) {
    console.error('❌ Error checking previews:', error);
  }
}

async function runFullTest() {
  console.log('🎯 Running full YouTube monitoring test...\n');
  
  // Step 1: Check current state
  await checkCurrentPreviews();
  
  // Step 2: Trigger monitoring
  await triggerYouTubeMonitoring();
  
  // Step 3: Wait a moment and check again
  console.log('\n⏳ Waiting 5 seconds for processing...');
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  // Step 4: Check results
  await checkCurrentPreviews();
  
  console.log('\n🎉 Test complete!');
  console.log('\n📋 Next Steps:');
  console.log('1. Check the "New Suggestions" tab in your app');
  console.log('2. Look for new article previews');
  console.log('3. If still no suggestions, check the Supabase dashboard logs');
  console.log('4. Verify YouTube channels are active and have recent videos');
}

// Run the test
if (import.meta.url === `file://${process.argv[1]}`) {
  runFullTest().catch(console.error);
}

export { triggerYouTubeMonitoring, triggerPreviewMode, checkCurrentPreviews }; 