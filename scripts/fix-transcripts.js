import { createClient } from '@supabase/supabase-js';

// Test and fix transcript extraction
async function fixTranscripts() {
  console.log('🔧 Starting transcript extraction fix...');
  
  try {
    // Create Supabase client
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      console.error('❌ Missing Supabase environment variables');
      console.log('Please set:');
      console.log('export VITE_SUPABASE_URL="your-url"');
      console.log('export SUPABASE_SERVICE_ROLE_KEY="your-key"');
      return;
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Get all videos with placeholder transcripts
    console.log('🔍 Finding videos with placeholder transcripts...');
    
    const { data: placeholderTranscripts, error: queryError } = await supabase
      .from('youtube_transcript_master')
      .select('video_id, transcript, source, confidence')
      .or('transcript.like.%temporary transcript%,transcript.like.%Video content analysis%')
      .limit(10); // Start with first 10 for testing
    
    if (queryError) {
      console.error('❌ Database query error:', queryError);
      return;
    }
    
    console.log(`📊 Found ${placeholderTranscripts?.length || 0} videos with placeholder transcripts`);
    
    if (!placeholderTranscripts || placeholderTranscripts.length === 0) {
      console.log('✅ No placeholder transcripts found!');
      return;
    }
    
    // Test the new fix-transcript-extraction function
    console.log('🧪 Testing new transcript extraction function...');
    
    for (const transcript of placeholderTranscripts) {
      console.log(`\n🔧 Processing video: ${transcript.video_id}`);
      console.log(`Current source: ${transcript.source}, confidence: ${transcript.confidence}`);
      
      try {
        const { data, error } = await supabase.functions.invoke('fix-transcript-extraction', {
          body: {
            video_id: transcript.video_id,
            user_id: 'system',
            force_refresh: true
          }
        });
        
        if (error) {
          console.error(`❌ Error for video ${transcript.video_id}:`, error);
          continue;
        }
        
        if (data?.success) {
          console.log(`✅ Success for video ${transcript.video_id}:`);
          console.log(`  - Source: ${data.source}`);
          console.log(`  - Confidence: ${data.confidence}`);
          console.log(`  - Transcript length: ${data.transcript?.length || 0} characters`);
          console.log(`  - Preview: ${data.transcript?.substring(0, 100)}...`);
        } else {
          console.log(`⚠️ Failed for video ${transcript.video_id}: ${data?.error}`);
        }
        
        // Add a small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`❌ Exception for video ${transcript.video_id}:`, error);
      }
    }
    
    console.log('\n🎉 Transcript extraction fix completed!');
    
    // Check results
    console.log('\n📊 Checking results...');
    
    const { data: updatedTranscripts, error: checkError } = await supabase
      .from('youtube_transcript_master')
      .select('video_id, source, confidence, transcript')
      .not('transcript', 'like', '%temporary transcript%')
      .not('transcript', 'like', '%Video content analysis%')
      .gte('confidence', 0.5)
      .limit(5);
    
    if (checkError) {
      console.error('❌ Error checking results:', checkError);
    } else {
      console.log(`✅ Found ${updatedTranscripts?.length || 0} good transcripts:`);
      updatedTranscripts?.forEach(t => {
        console.log(`  - ${t.video_id}: ${t.source} (confidence: ${t.confidence})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Script failed:', error);
  }
}

fixTranscripts();
