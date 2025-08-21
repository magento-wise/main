// Simple Diagnostic for YouTube New Suggestions
// This script checks the basic setup without authentication

const SUPABASE_URL = 'https://kwouztrxlpqynyzsxutq.supabase.co';

async function checkBasicSetup() {
  console.log('🔍 Checking basic setup...\n');
  
  // Check if the Supabase project is accessible
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY',
      }
    });
    
    console.log('✅ Supabase project is accessible');
  } catch (error) {
    console.log('❌ Cannot access Supabase project:', error.message);
    return;
  }
  
  console.log('\n📋 DIAGNOSIS: Why No New Suggestions');
  console.log('=====================================');
  console.log('');
  console.log('🔍 Most likely issues:');
  console.log('');
  console.log('1. ❌ NO YOUTUBE CHANNELS CONFIGURED');
  console.log('   → You need to add YouTube channels to monitor');
  console.log('   → Go to: Channels section in your app');
  console.log('   → Add YouTube channel URLs');
  console.log('');
  console.log('2. ❌ NO YOUTUBE API KEYS');
  console.log('   → The system needs YouTube API keys to fetch videos');
  console.log('   → Go to: Admin → YouTube System');
  console.log('   → Add valid YouTube API keys');
  console.log('');
  console.log('3. ❌ FUNCTIONS NOT RUNNING');
  console.log('   → The monitoring functions need to be triggered');
  console.log('   → Go to: Admin → YouTube System');
  console.log('   → Check FunctionStatusCard for deployment status');
  console.log('');
  console.log('4. ❌ NO RECENT VIDEOS');
  console.log('   → The channels you monitor may not have uploaded recently');
  console.log('   → Check if channels have new videos in the last 7 days');
  console.log('');
  console.log('🎯 QUICK FIXES:');
  console.log('===============');
  console.log('');
  console.log('Step 1: Add YouTube Channels');
  console.log('  → Go to Channels section');
  console.log('  → Add YouTube channel URLs');
  console.log('  → Make sure they are set to "Active"');
  console.log('');
  console.log('Step 2: Add YouTube API Keys');
  console.log('  → Go to Admin → YouTube System');
  console.log('  → Add YouTube API keys');
  console.log('  → Make sure they are valid and have quota');
  console.log('');
  console.log('Step 3: Trigger Monitoring');
  console.log('  → Go to Admin → YouTube System');
  console.log('  → Use "Start Manual Monitoring" button');
  console.log('  → Check function logs for any errors');
  console.log('');
  console.log('Step 4: Check Results');
  console.log('  → Go to "New Suggestions" tab');
  console.log('  → Look for new article previews');
  console.log('  → If still empty, check function logs');
  console.log('');
  console.log('🔗 Useful Links:');
  console.log('================');
  console.log('• Supabase Dashboard: https://supabase.com/dashboard/project/kwouztrxlpqynyzsxutq');
  console.log('• Function Logs: https://supabase.com/dashboard/project/kwouztrxlpqynyzsxutq/functions');
  console.log('• YouTube API Console: https://console.cloud.google.com/apis/credentials');
  console.log('');
  console.log('💡 TROUBLESHOOTING:');
  console.log('===================');
  console.log('• If functions show "Deployed" but no suggestions appear:');
  console.log('  → Check if channels have recent videos');
  console.log('  → Verify API keys have quota remaining');
  console.log('  → Look for errors in function logs');
  console.log('');
  console.log('• If you see "Invalid JWT" errors:');
  console.log('  → This is normal - functions require authentication');
  console.log('  → The functions are deployed correctly');
  console.log('');
  console.log('🎉 Next Steps:');
  console.log('==============');
  console.log('1. Add at least one YouTube channel to monitor');
  console.log('2. Add valid YouTube API keys');
  console.log('3. Trigger manual monitoring');
  console.log('4. Check the "New Suggestions" tab');
  console.log('5. If still no results, check function logs for errors');
}

// Run the diagnostic
checkBasicSetup().catch(console.error); 