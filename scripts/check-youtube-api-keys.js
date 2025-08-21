import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL || 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseKey) {
  console.error('❌ No Supabase key found. Please set SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkYouTubeApiKeys() {
  console.log('🔍 Checking for YouTube API keys...\n');

  try {
    // Check platform_api_keys table
    console.log('📋 Checking platform_api_keys table...');
    const { data: platformKeys, error: platformError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube');

    if (platformError) {
      console.log('❌ Error querying platform_api_keys:', platformError.message);
    } else {
      console.log(`✅ Found ${platformKeys?.length || 0} YouTube API keys in platform_api_keys`);
      if (platformKeys && platformKeys.length > 0) {
        platformKeys.forEach((key, index) => {
          console.log(`  ${index + 1}. Status: ${key.status}, Created: ${key.created_at}`);
        });
      }
    }

    // Check youtube_api_keys table
    console.log('\n📋 Checking youtube_api_keys table...');
    const { data: legacyKeys, error: legacyError } = await supabase
      .from('youtube_api_keys')
      .select('*');

    if (legacyError) {
      console.log('❌ Error querying youtube_api_keys:', legacyError.message);
    } else {
      console.log(`✅ Found ${legacyKeys?.length || 0} YouTube API keys in youtube_api_keys`);
      if (legacyKeys && legacyKeys.length > 0) {
        legacyKeys.forEach((key, index) => {
          console.log(`  ${index + 1}. Active: ${key.is_active}, Created: ${key.created_at}`);
        });
      }
    }

    // Check user_api_keys table
    console.log('\n📋 Checking user_api_keys table...');
    const { data: userKeys, error: userError } = await supabase
      .from('user_api_keys')
      .select('*')
      .eq('api_provider', 'youtube');

    if (userError) {
      console.log('❌ Error querying user_api_keys:', userError.message);
    } else {
      console.log(`✅ Found ${userKeys?.length || 0} YouTube API keys in user_api_keys`);
      if (userKeys && userKeys.length > 0) {
        userKeys.forEach((key, index) => {
          console.log(`  ${index + 1}. Active: ${key.is_active}, User: ${key.user_id}`);
        });
      }
    }

    // Summary
    const totalKeys = (platformKeys?.length || 0) + (legacyKeys?.length || 0) + (userKeys?.length || 0);
    console.log(`\n📊 Summary: Found ${totalKeys} total YouTube API keys across all tables`);

    if (totalKeys === 0) {
      console.log('\n⚠️  No YouTube API keys found! This is why the processing is failing.');
      console.log('💡 Solution: Add a YouTube API key in the admin settings.');
    } else {
      console.log('\n✅ YouTube API keys are available. The processing should work now.');
    }

  } catch (error) {
    console.error('❌ Error checking API keys:', error);
  }
}

checkYouTubeApiKeys();
