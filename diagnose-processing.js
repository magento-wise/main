// Diagnostic script to check processing pipeline status
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://kwoztrxlpqynyzsxutq.supabase.co',
  'your-anon-key' // Replace with actual key
);

async function diagnoseProcessing() {
  console.log('🔍 Diagnosing Processing Pipeline...\n');

  try {
    // 1. Check YouTube API Keys
    console.log('1. Checking YouTube API Keys...');
    const { data: apiKeys, error: apiKeyError } = await supabase
      .from('youtube_api_keys')
      .select('*');
    
    if (apiKeyError) {
      console.log('❌ Error accessing youtube_api_keys table:', apiKeyError.message);
      console.log('   This might mean the migration hasn\'t been run yet.');
    } else {
      console.log(`✅ Found ${apiKeys?.length || 0} YouTube API keys`);
      if (apiKeys?.length > 0) {
        console.log('   Active keys:', apiKeys.filter(k => k.is_active).length);
      }
    }

    // 2. Check platform_api_keys as fallback
    console.log('\n2. Checking platform_api_keys (fallback)...');
    const { data: platformKeys, error: platformError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube');
    
    if (platformError) {
      console.log('❌ Error accessing platform_api_keys table:', platformError.message);
    } else {
      console.log(`✅ Found ${platformKeys?.length || 0} YouTube keys in platform_api_keys`);
    }

    // 3. Check YouTube Channels
    console.log('\n3. Checking YouTube Channels...');
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*');
    
    if (channelsError) {
      console.log('❌ Error accessing youtube_channels table:', channelsError.message);
    } else {
      console.log(`✅ Found ${channels?.length || 0} YouTube channels`);
      if (channels?.length > 0) {
        console.log('   Active channels:', channels.filter(c => c.active_status).length);
        console.log('   Monitoring enabled:', channels.filter(c => c.monitoring_enabled).length);
      }
    }

    // 4. Check Article Previews
    console.log('\n4. Checking Article Previews...');
    const { data: previews, error: previewsError } = await supabase
      .from('article_previews')
      .select('*');
    
    if (previewsError) {
      console.log('❌ Error accessing article_previews table:', previewsError.message);
    } else {
      console.log(`✅ Found ${previews?.length || 0} article previews`);
      if (previews?.length > 0) {
        const statusCounts = {};
        previews.forEach(p => {
          statusCounts[p.status] = (statusCounts[p.status] || 0) + 1;
        });
        console.log('   Status breakdown:', statusCounts);
      }
    }

    // 5. Check Articles
    console.log('\n5. Checking Articles...');
    const { data: articles, error: articlesError } = await supabase
      .from('articles')
      .select('*');
    
    if (articlesError) {
      console.log('❌ Error accessing articles table:', articlesError.message);
    } else {
      console.log(`✅ Found ${articles?.length || 0} articles`);
      if (articles?.length > 0) {
        const statusCounts = {};
        articles.forEach(a => {
          statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
        });
        console.log('   Status breakdown:', statusCounts);
      }
    }

    // 6. Check Recent Processing Attempts
    console.log('\n6. Checking Recent Processing...');
    const { data: recentProcessing, error: processingError } = await supabase
      .from('processing_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (processingError) {
      console.log('❌ Error accessing processing_logs table:', processingError.message);
      console.log('   This table might not exist yet.');
    } else {
      console.log(`✅ Found ${recentProcessing?.length || 0} recent processing logs`);
      if (recentProcessing?.length > 0) {
        recentProcessing.forEach(log => {
          console.log(`   ${log.created_at}: ${log.status} - ${log.message}`);
        });
      }
    }

    // 7. Summary
    console.log('\n📊 SUMMARY:');
    console.log(`- YouTube API Keys: ${apiKeys?.length || 0} (${apiKeys?.filter(k => k.is_active).length || 0} active)`);
    console.log(`- YouTube Channels: ${channels?.length || 0} (${channels?.filter(c => c.active_status).length || 0} active)`);
    console.log(`- Article Previews: ${previews?.length || 0}`);
    console.log(`- Articles: ${articles?.length || 0}`);
    
    if (previews?.length === 0 && articles?.length === 0) {
      console.log('\n🚨 ISSUE DETECTED: No content in pipeline!');
      console.log('   This suggests the processing is not working.');
      console.log('   Possible causes:');
      console.log('   1. YouTube API key issues');
      console.log('   2. Processing function not deployed');
      console.log('   3. Database migration not run');
      console.log('   4. No active channels to process');
    } else {
      console.log('\n✅ Pipeline has content - processing might be working');
    }

  } catch (error) {
    console.error('❌ Diagnostic failed:', error);
  }
}

diagnoseProcessing(); 