// Run this to verify the YouTube API fix works
const SUPABASE_URL = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

fetch(`${SUPABASE_URL}/rest/v1/youtube_api_keys?select=*`, {
  headers: {
    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    'apikey': SUPABASE_ANON_KEY,
    'Content-Type': 'application/json'
  }
}).then(r => r.json()).then(keys => {
  console.log(`✅ Found ${keys.length} API key(s)`);
  const activeKeys = keys.filter(k => k.is_active);
  console.log(`✅ ${activeKeys.length} active key(s)`);
  
  if (activeKeys.length > 0) {
    console.log('🎉 YouTube API keys are configured!');
    console.log('🔧 The 500 errors should now be resolved.');
    console.log('📝 Try visiting /channels page again.');
    
    // Show key details (masked)
    activeKeys.forEach((key, index) => {
      console.log(`   ${index + 1}. Key ending in: ${key.api_key.slice(-8)}`);
      console.log(`      Quota: ${key.quota_used || 0}/${key.daily_quota || 10000}`);
    });
  } else {
    console.log('❌ No active API keys found.');
  }
}).catch(e => console.log('Error:', e.message));