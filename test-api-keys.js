// Test script to check YouTube API keys in both tables
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://kwoztrxlpqynyzsxutq.supabase.co',
  'your-anon-key' // Replace with actual key
);

async function testYouTubeApiKeys() {
  console.log('🔍 Testing YouTube API Keys Access...');
  
  try {
    // Test 1: Check youtube_api_keys table (primary source)
    console.log('\n📊 Checking youtube_api_keys table...');
    const { data: youtubeKeys, error: youtubeError } = await supabase
      .from('youtube_api_keys')
      .select('*');
    
    if (youtubeError) {
      console.log('❌ youtube_api_keys error:', youtubeError.message);
    } else {
      console.log(`✅ Found ${youtubeKeys?.length || 0} YouTube keys in youtube_api_keys`);
      if (youtubeKeys?.length > 0) {
        console.log('Active keys:', youtubeKeys.filter(k => k.is_active).length);
        console.log('Sample key:', youtubeKeys[0]?.api_key?.substring(0, 10) + '...');
      }
    }
    
    // Test 2: Check platform_api_keys table (fallback)
    console.log('\n📊 Checking platform_api_keys table (fallback)...');
    const { data: platformKeys, error: platformError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube');
    
    if (platformError) {
      console.log('❌ platform_api_keys error:', platformError.message);
    } else {
      console.log(`✅ Found ${platformKeys?.length || 0} YouTube keys in platform_api_keys`);
      if (platformKeys?.length > 0) {
        console.log('Active keys:', platformKeys.filter(k => k.status === 'active').length);
        console.log('Sample key:', platformKeys[0]?.api_key?.substring(0, 10) + '...');
      }
    }
    
    // Test 3: Check unified view
    console.log('\n📊 Checking youtube_api_keys_unified view...');
    const { data: unifiedKeys, error: unifiedError } = await supabase
      .from('youtube_api_keys_unified')
      .select('*');
    
    if (unifiedError) {
      console.log('❌ youtube_api_keys_unified error:', unifiedError.message);
    } else {
      console.log(`✅ Found ${unifiedKeys?.length || 0} YouTube keys in unified view`);
      if (unifiedKeys?.length > 0) {
        console.log('Active keys:', unifiedKeys.filter(k => k.status === 'active').length);
        console.log('Sample key:', unifiedKeys[0]?.api_key?.substring(0, 10) + '...');
      }
    }
    
    console.log('\n🎯 Test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testYouTubeApiKeys(); 