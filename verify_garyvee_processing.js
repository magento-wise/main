// Verify GaryVee processing results
const SUPABASE_URL = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

async function checkProcessingResults() {
  console.log('🔍 Checking GaryVee processing results...\n');
  
  try {
    // Check for today's transcripts
    const today = new Date().toISOString().split('T')[0];
    const response = await fetch(`${SUPABASE_URL}/rest/v1/youtube_transcript_master?created_at=gte.${today}T00:00:00&select=*&order=created_at.desc`, {
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    const transcripts = await response.json();
    
    console.log(`📊 PROCESSING VERIFICATION RESULTS:`);
    console.log(`=================================`);
    console.log(`Date: ${today}`);
    console.log(`Transcripts found today: ${transcripts.length}`);
    
    if (transcripts.length > 0) {
      console.log(`\n✅ SUCCESS: Found new transcript(s) from today's processing!`);
      
      transcripts.forEach((transcript, index) => {
        console.log(`\n${index + 1}. Video ID: ${transcript.video_id}`);
        console.log(`   Source: ${transcript.source}`);
        console.log(`   Confidence: ${transcript.confidence}`);
        console.log(`   Length: ${transcript.transcript?.length || 0} characters`);
        console.log(`   Created: ${new Date(transcript.created_at).toLocaleString()}`);
        console.log(`   Preview: ${transcript.transcript?.substring(0, 100)}...`);
      });
      
      // Analyze transcript quality
      const enhancedSources = ['youtube_captions', 'third_party', 'youtube_auto'];
      const enhanced = transcripts.filter(t => enhancedSources.includes(t.source));
      const fallback = transcripts.filter(t => !enhancedSources.includes(t.source));
      
      console.log(`\n📈 QUALITY ANALYSIS:`);
      console.log(`Enhanced transcripts: ${enhanced.length}`);
      console.log(`Fallback transcripts: ${fallback.length}`);
      
      if (enhanced.length > 0) {
        console.log(`✅ Great! Using enhanced transcript extraction`);
      } else {
        console.log(`⚠️  Using fallback method - consider adding YouTube API keys for better quality`);
      }
      
    } else {
      console.log(`\n❌ No transcripts found from today's processing`);
      console.log(`🤔 Possible reasons:`);
      console.log(`   1. Processing might have failed silently`);
      console.log(`   2. Transcripts might be stored in a different table`);
      console.log(`   3. Processing might not have actually created transcripts`);
    }
    
    // Check recent activity (last 2 hours)
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const recentResponse = await fetch(`${SUPABASE_URL}/rest/v1/youtube_transcript_master?created_at=gte.${twoHoursAgo}&select=*&order=created_at.desc&limit=10`, {
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    const recentTranscripts = await recentResponse.json();
    console.log(`\n⏰ Recent activity (last 2 hours): ${recentTranscripts.length} transcript(s)`);
    
    if (recentTranscripts.length > 0) {
      recentTranscripts.forEach((t, i) => {
        const timeAgo = Math.round((Date.now() - new Date(t.created_at).getTime()) / 60000);
        console.log(`   ${i+1}. Video ${t.video_id} (${timeAgo} min ago): ${t.source}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error checking processing results:', error.message);
  }
}

checkProcessingResults();