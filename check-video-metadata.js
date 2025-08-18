import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://kwouztrxlpqynyzsxutq.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function checkVideoMetadata() {
  console.log('🔍 Checking video metadata...')
  
  // Check total videos
  const { data: videos, error: videosError } = await supabase
    .from('youtube_org_videos')
    .select('*')
    .limit(5)
  
  console.log('📊 Sample videos:', videos)
  console.log('❌ Videos error:', videosError)
  
  // Check videos with good metadata
  const { data: goodVideos, error: goodError } = await supabase
    .from('youtube_org_videos')
    .select('*')
    .not('metadata', 'is', null)
    .limit(3)
  
  console.log('📊 Videos with metadata:', goodVideos)
  console.log('❌ Good videos error:', goodError)
  
  if (goodVideos && goodVideos.length > 0) {
    console.log('🎥 Sample video metadata:', JSON.stringify(goodVideos[0].metadata, null, 2))
  }
  
  // Check for article previews
  const { data: previews, error: previewsError } = await supabase
    .from('article_previews')
    .select('*')
    .limit(5)
  
  console.log('📊 Article previews count:', previews?.length || 0)
  console.log('📋 Sample previews:', previews)
  console.log('❌ Previews error:', previewsError)
}

checkVideoMetadata()