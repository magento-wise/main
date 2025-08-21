// Test script to check video counting function
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://your-project.supabase.co' // Replace with your actual URL
const supabaseKey = 'your-anon-key' // Replace with your actual key

const supabase = createClient(supabaseUrl, supabaseKey)

async function testVideoCountFunction() {
  console.log('🧪 Testing video count function...')
  
  try {
    // Test the function with a sample channel
    const { data, error } = await supabase.rpc('get_simple_video_count', {
      p_channel_id: 'UC3owDdLk7HL1dyQnkoBuRew', // Eric Siu's channel
      p_user_id: 'your-user-id', // Replace with actual user ID
      p_days: 7
    })

    if (error) {
      console.error('❌ Function error:', error)
      return
    }

    console.log('✅ Function response:', data)
    
    if (data) {
      console.log(`📊 Video count for last 7 days: ${data.total_videos}`)
      console.log(`📊 Recent videos: ${data.recent_videos}`)
      console.log(`📊 Filtered videos: ${data.filtered_videos}`)
      console.log(`📊 Shorts count: ${data.shorts_count}`)
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error)
  }
}

testVideoCountFunction()
