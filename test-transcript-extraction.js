import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://kwouztrxlpqynyzsxutq.supabase.co'
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY
const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testTranscriptExtraction() {
  console.log('🧪 Testing enhanced transcript extraction...')
  
  // First, authenticate as a valid user (yacov@ygl.co.il)
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: 'yacov@ygl.co.il',
    password: 'your-password' // You may need to provide the actual password or use API keys
  })
  
  if (authError) {
    console.log('❌ Authentication failed, trying with service role...')
    // Use service role key instead
    const serviceRoleSupabase = createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY)
    
    // Pick a video ID from our existing data
    const { data: sampleVideo } = await serviceRoleSupabase
      .from('youtube_transcript_master')
      .select('video_id')
      .limit(1)
      .single()
    
    if (!sampleVideo) {
      console.log('❌ No video IDs found in database')
      return
    }
    
    const videoId = sampleVideo.video_id
    console.log(`🎥 Testing with video ID: ${videoId}`)
    
    try {
      // Call function with service role client
      const response = await serviceRoleSupabase.functions.invoke('enhanced-transcript-extractor', {
        body: { 
          video_id: videoId, 
          user_id: '65517b9b-945c-4a94-8f99-e6bc2f57f511',
          force_refresh: true 
        }
      })
      
      console.log('📊 Service role response:', response)
      return
      
    } catch (error) {
      console.error('❌ Service role test failed:', error)
      return
    }
  }
  
  console.log('✅ Authenticated successfully')
  
  // Pick a video ID from our existing data
  const { data: sampleVideo } = await supabase
    .from('youtube_transcript_master')
    .select('video_id')
    .limit(1)
    .single()
  
  if (!sampleVideo) {
    console.log('❌ No video IDs found in database')
    return
  }
  
  const videoId = sampleVideo.video_id
  console.log(`🎥 Testing with video ID: ${videoId}`)
  
  try {
    // Call the enhanced-transcript-extractor function
    const response = await supabase.functions.invoke('enhanced-transcript-extractor', {
      body: { 
        video_id: videoId, 
        user_id: authData.user.id,
        force_refresh: true 
      }
    })
    
    console.log('📊 Function response:', response)
    
    if (response.data) {
      console.log('✅ Function executed successfully')
      console.log('📋 Result:', response.data)
      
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
    } else if (response.error) {
      console.log('❌ Function error:', response.error)
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error)
  }
}

testTranscriptExtraction()