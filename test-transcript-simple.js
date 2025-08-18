import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

console.log('🔑 Using service key ending in:', supabaseServiceKey?.slice(-8))

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function testTranscriptSimple() {
  console.log('🧪 Testing enhanced transcript extraction (service role)...')
  
  try {
    // Pick a video ID from our existing data
    const { data: sampleVideo, error: videoError } = await supabase
      .from('youtube_transcript_master')
      .select('video_id')
      .limit(1)
      .single()
    
    if (videoError || !sampleVideo) {
      console.log('❌ No video IDs found:', videoError)
      return
    }
    
    const videoId = sampleVideo.video_id
    console.log(`🎥 Testing with video ID: ${videoId}`)
    
    // Call the enhanced-transcript-extractor function directly
    const response = await fetch(`${supabaseUrl}/functions/v1/enhanced-transcript-extractor`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        video_id: videoId, 
        user_id: '65517b9b-945c-4a94-8f99-e6bc2f57f511',
        force_refresh: true 
      })
    })
    
    console.log('📊 Response status:', response.status)
    
    if (response.ok) {
      const data = await response.json()
      console.log('✅ Function executed successfully')
      console.log('📋 Result:', data)
      
      // Check if transcript was updated
      const { data: updatedTranscript } = await supabase
        .from('youtube_transcript_master')
        .select('*')
        .eq('video_id', videoId)
        .single()
        
      console.log('📝 Updated transcript in database:', {
        source: updatedTranscript?.source,
        confidence: updatedTranscript?.confidence,
        transcript_length: updatedTranscript?.transcript?.length,
        transcript_preview: updatedTranscript?.transcript?.substring(0, 100)
      })
    } else {
      const errorText = await response.text()
      console.log('❌ Function failed:', response.status, errorText)
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error)
  }
}

testTranscriptSimple()