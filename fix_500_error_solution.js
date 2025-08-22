// Fix the 500 errors from count-channel-videos function
// This script provides the complete solution

const SUPABASE_URL = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

console.log('🛠️  FIXING 500 ERRORS FROM count-channel-videos');
console.log('='.repeat(50));

console.log('\n🔍 ROOT CAUSE IDENTIFIED:');
console.log('❌ No YouTube API keys found in youtube_api_keys table');
console.log('❌ The count-channel-videos function requires YouTube API access');
console.log('❌ Without API keys, the function throws 500 Internal Server Error');

console.log('\n📋 UNDERSTANDING THE ERROR:');
console.log('When you visit /channels page, the frontend calls:');
console.log('  → count-channel-videos function');
console.log('  → Function tries to get YouTube API key');
console.log('  → No keys found in youtube_api_keys table');
console.log('  → Function throws: "YOUTUBE_API_KEY_MISSING" error');
console.log('  → This becomes a 500 error to the frontend');

console.log('\n🛠️  SOLUTION STEPS:');
console.log('');

// Step 1: Get YouTube API Key
console.log('📋 STEP 1: GET YOUTUBE API KEY');
console.log('----------------------------');
console.log('🔗 Go to: https://console.cloud.google.com/');
console.log('');
console.log('1️⃣  Create or select a Google Cloud project');
console.log('2️⃣  Enable YouTube Data API v3:');
console.log('   • Go to "APIs & Services" → "Library"');
console.log('   • Search for "YouTube Data API v3"');
console.log('   • Click "Enable"');
console.log('');
console.log('3️⃣  Create API credentials:');
console.log('   • Go to "APIs & Services" → "Credentials"');
console.log('   • Click "Create Credentials" → "API key"');
console.log('   • Copy the generated API key');
console.log('');
console.log('4️⃣  (Optional) Restrict the API key:');
console.log('   • Click on the created API key');
console.log('   • Under "API restrictions", select "YouTube Data API v3"');
console.log('   • Save');

// Step 2: Add API Key to Database
console.log('\n📋 STEP 2: ADD API KEY TO DATABASE');
console.log('--------------------------------');
console.log('🔗 Go to: https://kwouztrxlpqynyzsxutq.supabase.co/project/default/sql');
console.log('');
console.log('Copy and run this SQL query (replace YOUR_API_KEY_HERE):');
console.log('');
console.log('```sql');
console.log(`INSERT INTO youtube_api_keys (`);
console.log(`  api_key,`);
console.log(`  is_active,`);
console.log(`  daily_quota,`);
console.log(`  quota_used,`);
console.log(`  description`);
console.log(`) VALUES (`);
console.log(`  'YOUR_YOUTUBE_API_KEY_HERE',  -- Replace with your actual API key`);
console.log(`  true,                         -- Set to active`);
console.log(`  10000,                        -- Default daily quota`);
console.log(`  0,                            -- Current usage starts at 0`);
console.log(`  'Main YouTube API Key'        -- Description`);
console.log(`);`);
console.log('```');

// Step 3: Verify the Fix
console.log('\n📋 STEP 3: VERIFY THE FIX');
console.log('------------------------');
console.log('After adding the API key, run this verification:');

async function createVerificationScript() {
  const script = `
// Run this to verify the fix works
const SUPABASE_URL = '${SUPABASE_URL}';
const SUPABASE_ANON_KEY = '${SUPABASE_ANON_KEY}';

fetch(\`\${SUPABASE_URL}/rest/v1/youtube_api_keys?select=*\`, {
  headers: {
    'Authorization': \`Bearer \${SUPABASE_ANON_KEY}\`,
    'apikey': SUPABASE_ANON_KEY,
    'Content-Type': 'application/json'
  }
}).then(r => r.json()).then(keys => {
  console.log(\`✅ Found \${keys.length} API key(s)\`);
  const activeKeys = keys.filter(k => k.is_active);
  console.log(\`✅ \${activeKeys.length} active key(s)\`);
  
  if (activeKeys.length > 0) {
    console.log('🎉 YouTube API keys are configured!');
    console.log('🔧 The 500 errors should now be resolved.');
    console.log('📝 Try visiting /channels page again.');
  } else {
    console.log('❌ No active API keys found.');
  }
}).catch(e => console.log('Error:', e.message));
`;

  // Write verification script to file
  require('fs').writeFileSync('verify_youtube_api_fix.js', script);
  console.log('📝 Created verification script: verify_youtube_api_fix.js');
}

// Step 4: Understanding the Flow
console.log('\n📋 STEP 4: UNDERSTANDING THE FIXED FLOW');
console.log('--------------------------------------');
console.log('After adding the API key, here\'s what happens:');
console.log('');
console.log('1️⃣  User visits /channels page');
console.log('2️⃣  Frontend calls count-channel-videos function');
console.log('3️⃣  Function queries youtube_api_keys table');
console.log('4️⃣  ✅ Finds active API key');
console.log('5️⃣  ✅ Uses API key to call YouTube Data API');
console.log('6️⃣  ✅ Returns video count data successfully');
console.log('7️⃣  ✅ Frontend displays the data (no more 500 errors)');

// Step 5: Troubleshooting
console.log('\n📋 STEP 5: TROUBLESHOOTING');
console.log('-------------------------');
console.log('If you still get errors after adding the API key:');
console.log('');
console.log('🔍 ERROR: "API key not valid"');
console.log('   → Check if API key is correct');
console.log('   → Verify YouTube Data API v3 is enabled');
console.log('');
console.log('🔍 ERROR: "Quota exceeded"');
console.log('   → You\'ve hit the daily limit (10,000 requests)');
console.log('   → Wait until tomorrow or add another API key');
console.log('');
console.log('🔍 ERROR: "Access denied"');
console.log('   → Check API key restrictions');
console.log('   → Make sure no IP restrictions prevent access');

// Summary
console.log('\n🎯 SUMMARY');
console.log('----------');
console.log('The 500 errors you\'re seeing are caused by missing YouTube API keys.');
console.log('Follow the steps above to add a YouTube API key to your database.');
console.log('This will resolve all the repeated 500 errors from count-channel-videos.');
console.log('');
console.log('📞 Need help?');
console.log('   1. Check the Supabase Edge Function logs');
console.log('   2. Verify the API key works by testing it manually');
console.log('   3. Ensure the youtube_api_keys table has the correct structure');

// Create verification script
try {
  createVerificationScript();
} catch (error) {
  console.log('📝 Verification script creation skipped (file system not available)');
}

console.log('\n✅ Solution guide complete!');
console.log('🚀 Add your YouTube API key and the 500 errors will be resolved.');