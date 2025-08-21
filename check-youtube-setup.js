// Check YouTube Setup
// This script checks if YouTube monitoring is properly configured

const SUPABASE_URL = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY';

async function checkYouTubeChannels() {
  console.log('🔍 Checking YouTube channels configuration...');
  
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/youtube_channels?select=*&order=created_at.desc`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      }
    });
    
    const channels = await response.json();
    console.log('📺 YouTube Channels:', channels);
    console.log(`📊 Total channels: ${channels.length}`);
    
    const activeChannels = channels.filter(c => c.active_status);
    console.log(`✅ Active channels: ${activeChannels.length}`);
    
    if (activeChannels.length === 0) {
      console.log('❌ No active YouTube channels found!');
      console.log('💡 You need to add YouTube channels to monitor');
      return false;
    }
    
    console.log('✅ Found active channels:', activeChannels.map(c => c.channel_name));
    return true;
    
  } catch (error) {
    console.error('❌ Error checking channels:', error);
    return false;
  }
}

async function checkArticlePreviews() {
  console.log('\n🔍 Checking article previews...');
  
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/article_previews?select=*&order=created_at.desc&limit=10`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      }
    });
    
    const previews = await response.json();
    console.log('📋 Article Previews:', previews);
    console.log(`📊 Total previews: ${previews.length}`);
    
    const pendingPreviews = previews.filter(p => p.status === 'pending');
    console.log(`⏳ Pending previews: ${pendingPreviews.length}`);
    
    return previews.length > 0;
    
  } catch (error) {
    console.error('❌ Error checking previews:', error);
    return false;
  }
}

async function checkAPIKeys() {
  console.log('\n🔍 Checking YouTube API keys...');
  
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/platform_api_keys?select=*&platform=eq.youtube`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      }
    });
    
    const keys = await response.json();
    console.log('🔑 YouTube API Keys:', keys);
    console.log(`📊 Total keys: ${keys.length}`);
    
    const validKeys = keys.filter(k => k.is_valid);
    console.log(`✅ Valid keys: ${validKeys.length}`);
    
    const availableKeys = keys.filter(k => k.daily_quota_used < k.daily_quota_limit);
    console.log(`🟢 Available keys: ${availableKeys.length}`);
    
    return availableKeys.length > 0;
    
  } catch (error) {
    console.error('❌ Error checking API keys:', error);
    return false;
  }
}

async function runSetupCheck() {
  console.log('🎯 Checking YouTube monitoring setup...\n');
  
  const hasChannels = await checkYouTubeChannels();
  const hasPreviews = await checkArticlePreviews();
  const hasAPIKeys = await checkAPIKeys();
  
  console.log('\n📋 Setup Summary:');
  console.log(`✅ YouTube Channels: ${hasChannels ? 'YES' : 'NO'}`);
  console.log(`✅ Article Previews: ${hasPreviews ? 'YES' : 'NO'}`);
  console.log(`✅ API Keys: ${hasAPIKeys ? 'YES' : 'NO'}`);
  
  if (!hasChannels) {
    console.log('\n❌ ISSUE: No active YouTube channels found!');
    console.log('💡 SOLUTION: Add YouTube channels to monitor in the Channels section');
  }
  
  if (!hasAPIKeys) {
    console.log('\n❌ ISSUE: No available YouTube API keys!');
    console.log('💡 SOLUTION: Add valid YouTube API keys in the admin panel');
  }
  
  if (hasChannels && hasAPIKeys && !hasPreviews) {
    console.log('\n❌ ISSUE: Channels and API keys exist but no previews generated');
    console.log('💡 SOLUTION: The monitoring functions may not be working properly');
    console.log('💡 Try running the manual trigger script');
  }
  
  if (hasChannels && hasAPIKeys && hasPreviews) {
    console.log('\n✅ Setup looks good! Check the New Suggestions tab in your app');
  }
  
  console.log('\n🎉 Setup check complete!');
}

// Run the check
if (import.meta.url === `file://${process.argv[1]}`) {
  runSetupCheck().catch(console.error);
}

export { checkYouTubeChannels, checkArticlePreviews, checkAPIKeys }; 