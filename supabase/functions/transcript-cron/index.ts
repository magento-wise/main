import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    })
  }

  try {
    console.log('🚀 Transcript cron job started')
    
    // Check environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('❌ Missing environment variables')
      throw new Error('Missing required environment variables')
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    console.log('✅ Supabase client created successfully')

    // Get system settings
    const { data: settings, error: settingsError } = await supabase
      .from('transcript_settings')
      .select('*')
      .limit(1)
      .single()

    if (settingsError) {
      console.error('❌ Error fetching transcript settings:', settingsError)
      throw new Error(`Failed to fetch settings: ${settingsError.message}`)
    }

    console.log('🔧 Transcript settings:', settings)

    // Check if auto-extraction is enabled
    if (!settings.auto_extract) {
      console.log('⏸️ Auto transcript extraction is disabled')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Auto transcript extraction is disabled',
          auto_extract: false
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get channels that need monitoring
    const { data: channelsToMonitor, error: channelsError } = await supabase.rpc('get_channels_for_monitoring')
    
    if (channelsError) {
      console.error('❌ Error getting channels for monitoring:', channelsError)
      throw new Error(`Failed to get channels for monitoring: ${channelsError.message}`)
    }

    console.log(`📊 Found ${channelsToMonitor?.length || 0} channels to monitor`)

    if (!channelsToMonitor || channelsToMonitor.length === 0) {
      console.log('📊 No channels need monitoring at this time')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No channels need monitoring',
          channels_processed: 0
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Trigger the youtube-monitor function for transcript extraction
    const youtubeMonitorUrl = `${supabaseUrl}/functions/v1/youtube-monitor`
    
    const monitorResponse = await fetch(youtubeMonitorUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        transcriptExtraction: true,
        scheduledRun: true,
        trigger: 'cron'
      })
    })

    if (!monitorResponse.ok) {
      const errorText = await monitorResponse.text()
      console.error('❌ Error triggering youtube-monitor:', errorText)
      throw new Error(`Failed to trigger youtube-monitor: ${monitorResponse.status} ${monitorResponse.statusText}`)
    }

    const monitorResult = await monitorResponse.json()
    console.log('✅ YouTube monitor triggered successfully:', monitorResult)

    // Get pending transcripts that need processing
    const { data: pendingTranscripts, error: pendingError } = await supabase
      .from('youtube_transcripts')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(10) // Process 10 at a time to avoid overload

    if (pendingError) {
      console.error('❌ Error fetching pending transcripts:', pendingError)
    } else {
      console.log(`📄 Found ${pendingTranscripts?.length || 0} pending transcripts to process`)
      
      // Process pending transcripts
      for (const transcript of pendingTranscripts || []) {
        try {
          console.log(`📄 Processing transcript for video: ${transcript.video_id}`)
          
          // Trigger the transcript-extractor function
          const extractorUrl = `${supabaseUrl}/functions/v1/transcript-extractor`
          
          const extractorResponse = await fetch(extractorUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${supabaseServiceKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              video_id: transcript.video_id,
              channel_id: transcript.channel_id,
              title: transcript.title || 'Unknown Title',
              language: transcript.language || 'en',
              published_at: transcript.published_at
            })
          })

          if (!extractorResponse.ok) {
            const errorText = await extractorResponse.text()
            console.error(`❌ Error extracting transcript for ${transcript.video_id}:`, errorText)
            
            // Update transcript status to failed
            await supabase.rpc('insert_transcript', {
              p_video_id: transcript.video_id,
              p_channel_id: transcript.channel_id,
              p_title: transcript.title || 'Unknown Title',
              p_transcript_text: '',
              p_language: transcript.language || 'en',
              p_published_at: transcript.published_at,
              p_status: 'failed',
              p_metadata: { error: `Extraction failed: ${extractorResponse.status} ${extractorResponse.statusText}` }
            })
          } else {
            const extractorResult = await extractorResponse.json()
            console.log(`✅ Transcript extracted successfully for ${transcript.video_id}:`, extractorResult)
          }

          // Add a small delay between requests to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000))

        } catch (transcriptError) {
          console.error(`❌ Error processing transcript ${transcript.video_id}:`, transcriptError)
        }
      }
    }

    // Log summary
    const summary = {
      channels_processed: channelsToMonitor.length,
      pending_transcripts_processed: pendingTranscripts?.length || 0,
      cron_interval_minutes: settings.cron_interval_minutes,
      auto_extract: settings.auto_extract
    }

    console.log('📊 Cron job summary:', summary)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Transcript cron job completed successfully',
        ...summary
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Transcript cron job error:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
