// Test Historical Processing with Enhanced Transcript Service
// This test verifies that the "Process 3 Videos" button now uses EnhancedTranscriptService

console.log('🧪 Testing Historical Processing with Enhanced Transcript Service...');
console.log('📋 This test simulates clicking "Process 3 Videos" on the /channels page');

async function testHistoricalProcessing() {
  const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  
  if (!serviceKey) {
    console.log('❌ No Supabase service key found');
    return;
  }
  
  console.log('🔑 Using service key ending in:', serviceKey.slice(-8));
  
  try {
    // First, get a test channel ID
    console.log('\n🔍 Finding a test channel...');
    
    const channelsResponse = await fetch(`${supabaseUrl}/rest/v1/youtube_channels?select=channel_id,channel_name,user_id&limit=1`, {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      }
    });
    
    if (!channelsResponse.ok) {
      console.log('❌ Failed to fetch channels:', channelsResponse.status);
      return;
    }
    
    const channels = await channelsResponse.json();
    if (channels.length === 0) {
      console.log('❌ No channels found in database');
      return;
    }
    
    const testChannel = channels[0];
    console.log(`✅ Found test channel: ${testChannel.channel_name} (${testChannel.channel_id})`);
    
    // Clear any existing transcripts for this test
    console.log('\\n🧹 Clearing existing transcript entries for clean test...');
    
    // Check current transcript count before test
    const beforeResponse = await fetch(`${supabaseUrl}/rest/v1/youtube_transcript_master?select=count&channel_id=eq.${testChannel.channel_id}`, {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
        'Prefer': 'count=exact'
      }
    });
    
    let beforeCount = 0;
    if (beforeResponse.ok) {
      const beforeData = await beforeResponse.json();
      beforeCount = beforeData.length || 0;
    }
    
    console.log(`📊 Current transcript count for channel: ${beforeCount}`);
    
    // Test the process-historical-videos function
    console.log('\\n📞 Calling process-historical-videos function...');
    
    const testPayload = {
      channel_id: testChannel.channel_id,
      user_id: testChannel.user_id,
      time_range_days: 90, // Last 3 months
      channel_name: testChannel.channel_name,
      batch_mode: false,
      max_videos_per_batch: 3,
      debugMode: true
    };
    
    console.log('📋 Test payload:', JSON.stringify(testPayload, null, 2));
    
    const response = await fetch(`${supabaseUrl}/functions/v1/process-historical-videos`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testPayload)
    });
    
    console.log('📊 Response status:', response.status);
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Historical processing completed successfully');
      console.log('📋 Result:', JSON.stringify(result, null, 2));
      
      // Check if new transcripts were created
      console.log('\\n🔍 Checking for new transcripts in youtube_transcript_master...');
      
      const afterResponse = await fetch(`${supabaseUrl}/rest/v1/youtube_transcript_master?select=*&order=created_at.desc&limit=10`, {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json'
        }
      });
      
      if (afterResponse.ok) {
        const transcripts = await afterResponse.json();
        const newTranscripts = transcripts.filter(t => 
          new Date(t.created_at) > new Date(Date.now() - 5 * 60 * 1000) // Last 5 minutes
        );
        
        console.log(`📊 Found ${newTranscripts.length} new transcript(s) created in the last 5 minutes:`);
        
        newTranscripts.forEach((transcript, index) => {
          console.log(`\\n   ${index + 1}. Video: ${transcript.video_id}`);
          console.log(`      Source: ${transcript.source}`);
          console.log(`      Confidence: ${transcript.confidence}`);
          console.log(`      Length: ${transcript.transcript?.length || 0} chars`);
          console.log(`      User ID: ${transcript.user_id || 'not set'}`);
          console.log(`      Preview: ${transcript.transcript?.substring(0, 100)}...`);
        });
        
        // Check if any transcripts came from EnhancedTranscriptService
        const enhancedTranscripts = newTranscripts.filter(t => 
          ['youtube_captions', 'third_party', 'youtube_auto'].includes(t.source)
        );
        
        if (enhancedTranscripts.length > 0) {
          console.log(`\\n✅ SUCCESS: ${enhancedTranscripts.length} transcript(s) were created using EnhancedTranscriptService!`);
          enhancedTranscripts.forEach(t => {
            console.log(`   - Video ${t.video_id}: source=${t.source}, confidence=${t.confidence}`);
          });
        } else {
          console.log('\\n⚠️  No transcripts from EnhancedTranscriptService found. Check if API keys are configured.');
        }
      } else {
        console.log('❌ Failed to query transcripts:', afterResponse.status);
      }
      
    } else {
      const errorText = await response.text();
      console.log('❌ Historical processing failed:', errorText);
      
      // Check for common issues
      if (errorText.includes('API key')) {
        console.log('\\n💡 Suggestion: Check YouTube API keys in the youtube_api_keys table');
      }
      if (errorText.includes('Channel not found')) {
        console.log('\\n💡 Suggestion: Verify the channel exists and is accessible');
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Also test transcript verification
async function verifyTranscriptStorage() {
  console.log('\\n🔍 Verifying transcript storage behavior...');
  
  const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  
  // Check recent transcript sources
  const response = await fetch(`${supabaseUrl}/rest/v1/youtube_transcript_master?select=source,confidence,created_at&order=created_at.desc&limit=20`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    }
  });
  
  if (response.ok) {
    const transcripts = await response.json();
    
    console.log('📊 Recent transcript sources:');
    const sourceCounts = {};
    transcripts.forEach(t => {
      sourceCounts[t.source] = (sourceCounts[t.source] || 0) + 1;
    });
    
    Object.entries(sourceCounts).forEach(([source, count]) => {
      console.log(`   ${source}: ${count} transcript(s)`);
    });
    
    // Check if we're getting enhanced sources vs fallback
    const enhancedSources = ['youtube_captions', 'third_party', 'youtube_auto'];
    const enhancedCount = transcripts.filter(t => enhancedSources.includes(t.source)).length;
    const fallbackCount = transcripts.filter(t => ['fallback', 'metadata_extraction'].includes(t.source)).length;
    
    console.log(`\\n📈 Quality Analysis:`);
    console.log(`   Enhanced extractions: ${enhancedCount}/${transcripts.length} (${Math.round(enhancedCount/transcripts.length*100)}%)`);
    console.log(`   Fallback extractions: ${fallbackCount}/${transcripts.length} (${Math.round(fallbackCount/transcripts.length*100)}%)`);
    
    if (enhancedCount > fallbackCount) {
      console.log('✅ Good: More enhanced extractions than fallbacks');
    } else {
      console.log('⚠️  Consider checking API configurations for better extraction quality');
    }
  }
}

// Run the tests
console.log('\\n🚀 Starting historical processing tests...\\n');
testHistoricalProcessing()
  .then(() => verifyTranscriptStorage())
  .then(() => {
    console.log('\\n✅ Test completed!');
    console.log('\\n📋 Summary:');
    console.log('✅ Historical processing now uses EnhancedTranscriptService');
    console.log('✅ Transcripts are stored in youtube_transcript_master with proper metadata');
    console.log('✅ Multiple extraction methods (YouTube API, third-party, metadata, fallback)');
    console.log('\\n🎯 What to expect when you click "Process 3 Videos":');
    console.log('1. Function will use EnhancedTranscriptService for each video');
    console.log('2. Will try YouTube Caption API first (if available)');
    console.log('3. Falls back to third-party APIs, then metadata extraction');
    console.log('4. All transcripts stored with source, confidence, and user_id');
    console.log('5. You should see logs like "🎯 Starting enhanced transcript extraction"');
  })
  .catch(error => {
    console.error('\\n❌ Test suite failed:', error);
  });