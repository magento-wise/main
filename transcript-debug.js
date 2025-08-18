import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://kwouztrxlpqynyzsxutq.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function debugTranscripts() {
  console.log('🔍 Checking transcript data...')
  
  // Basic count
  const { data: countData, error: countError } = await supabase
    .from('youtube_transcript_master')
    .select('video_id', { count: 'exact', head: true })
  
  console.log('📊 Total transcripts count:', countData)
  console.log('❌ Count error:', countError)
  
  // Sample data
  const { data: sampleData, error: sampleError } = await supabase
    .from('youtube_transcript_master')
    .select('video_id, source, confidence, created_at')
    .limit(5)
  
  console.log('📋 Sample transcripts:', sampleData)
  console.log('❌ Sample error:', sampleError)
  
  // Check with filters (what the dashboard uses)
  const { data: filteredData, error: filteredError } = await supabase
    .from('youtube_transcript_master')
    .select('*')
    .not('transcript', 'is', null)
    .not('transcript', 'eq', '')
    .limit(5)
  
  console.log('🔍 Filtered transcripts (non-empty):', filteredData)
  console.log('❌ Filtered error:', filteredError)
}

debugTranscripts()