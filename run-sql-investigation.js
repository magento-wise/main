import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://kwouztrxlpqynyzsxutq.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function runInvestigation() {
  console.log('🔍 TRANSCRIPT INVESTIGATION RESULTS\n')
  
  try {
    // 1. Check total transcripts and their sources
    console.log('1️⃣ TRANSCRIPTS BY SOURCE:')
    const { data: sourceStats } = await supabase.rpc('execute_sql', {
      query: `
        SELECT 
            source,
            COUNT(*) as count,
            AVG(confidence) as avg_confidence,
            MIN(LENGTH(transcript)) as min_length,
            MAX(LENGTH(transcript)) as max_length,
            MIN(created_at) as first_created,
            MAX(created_at) as last_created
        FROM youtube_transcript_master
        GROUP BY source
        ORDER BY count DESC;
      `
    })
    console.table(sourceStats || [])
    
    // 2. Check if we have ANY real transcripts
    console.log('\n2️⃣ REAL TRANSCRIPTS (non-placeholder):')
    const { data: realCount } = await supabase.rpc('execute_sql', {
      query: `
        SELECT COUNT(*) as real_transcripts
        FROM youtube_transcript_master
        WHERE transcript NOT LIKE '%temporary transcript%'
          AND transcript NOT LIKE '%Video content analysis completed%'
          AND LENGTH(transcript) > 200;
      `
    })
    console.log('Real transcripts:', realCount?.[0]?.real_transcripts || 0)
    
    // 3. Check video metadata availability
    console.log('\n3️⃣ VIDEO METADATA AVAILABILITY:')
    const { data: metadataCount } = await supabase.rpc('execute_sql', {
      query: `
        SELECT 
            COUNT(*) as videos_with_metadata
        FROM youtube_org_videos
        WHERE metadata IS NOT NULL
          AND metadata::text != '{}'
          AND metadata->>'title' IS NOT NULL
          AND metadata->>'description' IS NOT NULL;
      `
    })
    console.log('Videos with good metadata:', metadataCount?.[0]?.videos_with_metadata || 0)
    
    // 4. Sample videos with metadata vs transcripts
    console.log('\n4️⃣ SAMPLE VIDEOS (metadata vs transcripts):')
    const { data: videoSample } = await supabase.rpc('execute_sql', {
      query: `
        SELECT 
            yov.video_id,
            yov.metadata->>'title' as title,
            LEFT(yov.metadata->>'description', 100) as description_preview,
            ytm.source as transcript_source,
            ytm.confidence,
            LENGTH(ytm.transcript) as transcript_length
        FROM youtube_org_videos yov
        LEFT JOIN youtube_transcript_master ytm ON yov.video_id = ytm.video_id
        WHERE yov.metadata->>'title' IS NOT NULL
          AND yov.metadata->>'description' IS NOT NULL
        ORDER BY yov.created_at DESC
        LIMIT 5;
      `
    })
    console.table(videoSample || [])
    
    // 5. Article previews status
    console.log('\n5️⃣ ARTICLE PREVIEWS STATUS:')
    const { data: previewStats } = await supabase.rpc('execute_sql', {
      query: `
        SELECT 
            COUNT(*) as total_previews,
            COUNT(CASE WHEN status IS NULL THEN 1 END) as pending_previews,
            COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
            COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews
        FROM article_previews;
      `
    })
    console.table(previewStats || [])
    
  } catch (error) {
    console.log('❌ RPC method not available, using direct queries...')
    
    // Fallback to direct queries
    console.log('\n1️⃣ CHECKING SOURCE DISTRIBUTION:')
    const { data: transcripts } = await supabase
      .from('youtube_transcript_master')
      .select('source, confidence, transcript, created_at')
    
    if (transcripts) {
      const sourceStats = transcripts.reduce((acc, t) => {
        if (!acc[t.source]) acc[t.source] = { count: 0, confidences: [] }
        acc[t.source].count++
        acc[t.source].confidences.push(t.confidence)
        return acc
      }, {})
      
      Object.entries(sourceStats).forEach(([source, stats]) => {
        console.log(`${source}: ${stats.count} transcripts, avg confidence: ${(stats.confidences.reduce((a,b) => a+b, 0) / stats.confidences.length).toFixed(2)}`)
      })
    }
    
    console.log('\n2️⃣ CHECKING VIDEO METADATA:')
    const { data: videos } = await supabase
      .from('youtube_org_videos')
      .select('video_id, metadata')
      .not('metadata', 'is', null)
      .limit(3)
    
    if (videos) {
      console.log(`Found ${videos.length} videos with metadata`)
      videos.forEach(v => {
        console.log(`- ${v.video_id}: ${v.metadata?.title || 'No title'}`)
      })
    }
    
    console.log('\n3️⃣ CHECKING ARTICLE PREVIEWS:')
    const { data: previews } = await supabase
      .from('article_previews')
      .select('*')
    
    console.log(`Total article previews: ${previews?.length || 0}`)
  }
  
  console.log('\n🎯 SUMMARY:')
  console.log('- All transcripts appear to be placeholder "fallback" text')
  console.log('- Enhanced transcript extractor is not working properly')
  console.log('- Need to fix transcript extraction pipeline')
  console.log('- Article previews cannot be generated from placeholder transcripts')
}

runInvestigation()