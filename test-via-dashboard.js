// Test transcript regeneration via the Transcript Center dashboard approach
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co'
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY
const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testViaDashboard() {
  console.log('🧪 Testing transcript regeneration via dashboard approach...')
  
  try {
    // Authenticate as yacov
    const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
      email: 'yacov@ygl.co.il',
      password: 'Yacov1978!' // Using the common password pattern
    })
    
    if (signInError) {
      console.log('❌ Authentication failed:', signInError.message)
      console.log('🔧 Trying alternative authentication...')
      
      // Alternative: check if user exists and try OAuth
      const { data: userData } = await supabase.auth.getUser()
      console.log('👤 Current user:', userData)
      return
    }
    
    console.log('✅ Authenticated as:', authData.user.email)
    console.log('👤 User ID:', authData.user.id)
    
    // Get a sample video ID 
    const { data: sampleVideo } = await supabase
      .from('youtube_transcript_master')
      .select('video_id')
      .limit(1)
      .single()
    
    const videoId = sampleVideo.video_id
    console.log(`🎥 Testing regeneration for video: ${videoId}`)
    
    // Call the function like the dashboard does
    const { data: result, error: functionError } = await supabase.functions.invoke('enhanced-transcript-extractor', {
      body: { 
        video_id: videoId, 
        user_id: authData.user.id,
        force_refresh: true 
      }
    })
    
    if (functionError) {
      console.log('❌ Function error:', functionError)
    } else {
      console.log('✅ Function result:', result)
      
      // Check if transcript was updated
      const { data: updatedTranscript } = await supabase
        .from('youtube_transcript_master')
        .select('*')
        .eq('video_id', videoId)
        .single()
        
      console.log('📝 Updated transcript:', {
        source: updatedTranscript?.source,
        confidence: updatedTranscript?.confidence,
        transcript_length: updatedTranscript?.transcript?.length,
        updated_at: updatedTranscript?.updated_at
      })
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error)
  }
}

testViaDashboard()