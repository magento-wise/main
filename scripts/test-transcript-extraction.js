import { createClient } from '@supabase/supabase-js';

// Test transcript extraction for a specific video
const testVideoId = 'iIy8eKGLyZ4'; // One of the video IDs from your list

async function testTranscriptExtraction() {
  console.log('🔍 Testing transcript extraction for video:', testVideoId);
  
  try {
    // Create Supabase client
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      console.error('❌ Missing Supabase environment variables');
      return;
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Test the enhanced transcript extractor
    console.log('📝 Calling enhanced transcript extractor...');
    
    const { data, error } = await supabase.functions.invoke('enhanced-transcript-extractor', {
      body: {
        video_id: testVideoId,
        user_id: 'test-user',
        force_refresh: true
      }
    });
    
    if (error) {
      console.error('❌ Enhanced extractor error:', error);
    } else {
      console.log('✅ Enhanced extractor result:', {
        success: data?.success,
        source: data?.source,
        confidence: data?.confidence,
        transcriptLength: data?.transcript?.length || 0,
        transcriptPreview: data?.transcript?.substring(0, 200) + '...'
      });
    }
    
    // Check what's currently in the database
    console.log('🔍 Checking current database state...');
    
    const { data: currentTranscript, error: dbError } = await supabase
      .from('youtube_transcript_master')
      .select('*')
      .eq('video_id', testVideoId)
      .single();
    
    if (dbError) {
      console.error('❌ Database query error:', dbError);
    } else {
      console.log('📊 Current transcript in database:', {
        source: currentTranscript?.source,
        confidence: currentTranscript?.confidence,
        transcriptLength: currentTranscript?.transcript?.length || 0,
        transcriptPreview: currentTranscript?.transcript?.substring(0, 200) + '...'
      });
    }
    
    // Test YouTube API directly
    console.log('🔍 Testing YouTube API directly...');
    
    // Get an API key
    const { data: apiKeys, error: keyError } = await supabase
      .from('platform_api_keys')
      .select('api_key')
      .eq('provider', 'youtube')
      .eq('status', 'active')
      .limit(1)
      .single();
    
    if (keyError || !apiKeys?.api_key) {
      console.error('❌ No active YouTube API key found');
      return;
    }
    
    const apiKey = apiKeys.api_key;
    
    // Test video info
    const videoResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${testVideoId}&key=${apiKey}`
    );
    
    if (videoResponse.ok) {
      const videoData = await videoResponse.json();
      console.log('📺 Video info:', {
        title: videoData.items?.[0]?.snippet?.title,
        descriptionLength: videoData.items?.[0]?.snippet?.description?.length || 0,
        hasDescription: !!videoData.items?.[0]?.snippet?.description
      });
    } else {
      console.error('❌ YouTube API error:', videoResponse.status);
    }
    
    // Test captions
    const captionsResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/captions?part=snippet&videoId=${testVideoId}&key=${apiKey}`
    );
    
    if (captionsResponse.ok) {
      const captionsData = await captionsResponse.json();
      console.log('📋 Captions info:', {
        hasCaptions: captionsData.items && captionsData.items.length > 0,
        captionCount: captionsData.items?.length || 0,
        captionLanguages: captionsData.items?.map(item => item.snippet?.language) || []
      });
    } else {
      console.error('❌ Captions API error:', captionsResponse.status);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testTranscriptExtraction();
