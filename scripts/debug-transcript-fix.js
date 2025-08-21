import { createClient } from '@supabase/supabase-js';

// Debug transcript fix process
async function debugTranscriptFix() {
  console.log('🔍 Debugging transcript fix process...');
  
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
    
    // Step 1: Find placeholder transcripts
    console.log('\n🔍 Step 1: Finding placeholder transcripts...');
    
    const { data: placeholderTranscripts, error: queryError } = await supabase
      .from('youtube_transcript_master')
      .select('video_id, transcript, source, confidence')
      .or('transcript.like.%temporary transcript%,transcript.like.%Video content analysis%')
      .limit(3);
    
    if (queryError) {
      console.error('❌ Error finding placeholder transcripts:', queryError);
      return;
    }
    
    console.log(`📊 Found ${placeholderTranscripts?.length || 0} placeholder transcripts:`);
    placeholderTranscripts?.forEach(t => {
      console.log(`  - ${t.video_id}: ${t.source} (confidence: ${t.confidence})`);
      console.log(`    Preview: ${t.transcript.substring(0, 100)}...`);
    });
    
    if (!placeholderTranscripts || placeholderTranscripts.length === 0) {
      console.log('✅ No placeholder transcripts found!');
      return;
    }
    
    // Step 2: Test fix-transcript-extraction function
    console.log('\n🔧 Step 2: Testing fix-transcript-extraction function...');
    
    const testVideo = placeholderTranscripts[0];
    console.log(`🧪 Testing with video: ${testVideo.video_id}`);
    
    const { data, error } = await supabase.functions.invoke('fix-transcript-extraction', {
      body: {
        video_id: testVideo.video_id,
        user_id: 'test-user',
        force_refresh: true
      }
    });
    
    if (error) {
      console.error('❌ Function call error:', error);
      return;
    }
    
    console.log('📊 Function response:', {
      success: data?.success,
      source: data?.source,
      confidence: data?.confidence,
      transcriptLength: data?.transcript?.length || 0,
      transcriptPreview: data?.transcript?.substring(0, 200) + '...'
    });
    
    // Step 3: Check if transcript was actually updated in database
    console.log('\n💾 Step 3: Checking database after fix...');
    
    const { data: updatedTranscript, error: checkError } = await supabase
      .from('youtube_transcript_master')
      .select('video_id, transcript, source, confidence, updated_at')
      .eq('video_id', testVideo.video_id)
      .single();
    
    if (checkError) {
      console.error('❌ Error checking updated transcript:', checkError);
      return;
    }
    
    console.log('📊 Database state after fix:');
    console.log(`  - Video ID: ${updatedTranscript.video_id}`);
    console.log(`  - Source: ${updatedTranscript.source}`);
    console.log(`  - Confidence: ${updatedTranscript.confidence}`);
    console.log(`  - Updated at: ${updatedTranscript.updated_at}`);
    console.log(`  - Transcript length: ${updatedTranscript.transcript.length}`);
    console.log(`  - Transcript preview: ${updatedTranscript.transcript.substring(0, 200)}...`);
    
    // Step 4: Compare before and after
    console.log('\n📈 Step 4: Before vs After comparison:');
    console.log('BEFORE:');
    console.log(`  - Source: ${testVideo.source}`);
    console.log(`  - Confidence: ${testVideo.confidence}`);
    console.log(`  - Transcript: ${testVideo.transcript.substring(0, 100)}...`);
    
    console.log('\nAFTER:');
    console.log(`  - Source: ${updatedTranscript.source}`);
    console.log(`  - Confidence: ${updatedTranscript.confidence}`);
    console.log(`  - Transcript: ${updatedTranscript.transcript.substring(0, 100)}...`);
    
    // Step 5: Check if it's still a placeholder
    const isStillPlaceholder = updatedTranscript.transcript.includes('temporary transcript') || 
                              updatedTranscript.transcript.includes('Video content analysis');
    
    console.log(`\n🎯 Result: ${isStillPlaceholder ? '❌ Still placeholder' : '✅ Fixed!'}`);
    
    if (isStillPlaceholder) {
      console.log('🔍 The transcript is still a placeholder. This suggests:');
      console.log('  1. The function is not actually updating the database');
      console.log('  2. The function is returning success but not storing the result');
      console.log('  3. There might be a database constraint or permission issue');
    } else {
      console.log('✅ The transcript was successfully fixed!');
    }
    
  } catch (error) {
    console.error('❌ Debug script failed:', error);
  }
}

debugTranscriptFix();
