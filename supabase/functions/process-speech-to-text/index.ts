import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface TranscriptionRequest {
  callId: string;
  audioUrl?: string;
  language?: string;
  enableSpeakerDiarization?: boolean;
}

interface SpeakerSegment {
  speaker: string;
  start_time: number;
  end_time: number;
  text: string;
  confidence: number;
}

interface TranscriptionResult {
  text: string;
  speakers: SpeakerSegment[];
  timestamps: Array<{
    start: number;
    end: number;
    text: string;
  }>;
  confidence: number;
  language: string;
}

const MAX_RETRIES = 3;
const RETRY_DELAY = 2000; // 2 seconds

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Only allow POST requests
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse request body
    const request: TranscriptionRequest = await req.json()

    // Validate required fields
    if (!request.callId) {
      return new Response(
        JSON.stringify({ error: 'Missing required field: callId' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Get call information from database
    const { data: callData, error: callError } = await supabaseClient
      .from('sales_calls')
      .select('*')
      .eq('id', request.callId)
      .single()

    if (callError || !callData) {
      return new Response(
        JSON.stringify({ error: 'Call not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Update processing queue status
    await supabaseClient
      .from('processing_queue')
      .update({ 
        status: 'processing',
        started_at: new Date().toISOString()
      })
      .eq('call_id', request.callId)
      .eq('processing_step', 'transcription')

    // Use provided audioUrl or get from call data
    const audioUrl = request.audioUrl || callData.audio_url

    if (!audioUrl) {
      throw new Error('No audio URL available for transcription')
    }

    // Process transcription with retry logic
    let transcriptionResult: TranscriptionResult | null = null
    let lastError: Error | null = null

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        console.log(`Transcription attempt ${attempt} for call ${request.callId}`)
        
        transcriptionResult = await processTranscription(
          audioUrl,
          request.language || 'he', // Default to Hebrew
          request.enableSpeakerDiarization ?? true
        )
        
        break; // Success, exit retry loop
        
      } catch (error) {
        lastError = error as Error
        console.error(`Transcription attempt ${attempt} failed:`, error)
        
        if (attempt < MAX_RETRIES) {
          // Wait before retrying with exponential backoff
          const delay = RETRY_DELAY * Math.pow(2, attempt - 1)
          await new Promise(resolve => setTimeout(resolve, delay))
        }
      }
    }

    if (!transcriptionResult) {
      // All retries failed
      await supabaseClient
        .from('processing_queue')
        .update({ 
          status: 'failed',
          error_message: lastError?.message || 'Transcription failed after all retries',
          completed_at: new Date().toISOString()
        })
        .eq('call_id', request.callId)
        .eq('processing_step', 'transcription')

      return new Response(
        JSON.stringify({ 
          error: 'Transcription failed after all retries',
          details: lastError?.message 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Save transcription to database
    const transcriptionData = {
      call_id: request.callId,
      transcription_text: transcriptionResult.text,
      speakers: transcriptionResult.speakers,
      timestamps: transcriptionResult.timestamps,
      confidence_score: transcriptionResult.confidence,
      language_detected: transcriptionResult.language
    }

    const { error: insertError } = await supabaseClient
      .from('call_transcriptions')
      .upsert(transcriptionData)

    if (insertError) {
      console.error('Database insert error:', insertError)
      
      await supabaseClient
        .from('processing_queue')
        .update({ 
          status: 'failed',
          error_message: `Database error: ${insertError.message}`,
          completed_at: new Date().toISOString()
        })
        .eq('call_id', request.callId)
        .eq('processing_step', 'transcription')

      return new Response(
        JSON.stringify({ 
          error: 'Failed to save transcription',
          details: insertError.message 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Update call status
    await supabaseClient
      .from('sales_calls')
      .update({ status: 'transcribed' })
      .eq('id', request.callId)

    // Mark transcription as completed in queue
    await supabaseClient
      .from('processing_queue')
      .update({ 
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('call_id', request.callId)
      .eq('processing_step', 'transcription')

    // Add next processing step (audio analysis) to queue
    await supabaseClient
      .from('processing_queue')
      .insert({
        call_id: request.callId,
        processing_step: 'audio_analysis',
        status: 'pending',
        priority: 5
      })

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        callId: request.callId,
        transcription: {
          text: transcriptionResult.text,
          confidence: transcriptionResult.confidence,
          language: transcriptionResult.language,
          speakerCount: transcriptionResult.speakers.length,
          duration: transcriptionResult.timestamps.length > 0 
            ? transcriptionResult.timestamps[transcriptionResult.timestamps.length - 1].end 
            : 0
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Speech-to-text processing error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

async function processTranscription(
  audioUrl: string,
  language: string,
  enableSpeakerDiarization: boolean
): Promise<TranscriptionResult> {
  
  // Check if OpenAI API key is available
  const openaiApiKey = Deno.env.get('OPENAI_API_KEY')
  if (!openaiApiKey) {
    throw new Error('OpenAI API key not configured')
  }

  // Download audio file
  const audioResponse = await fetch(audioUrl)
  if (!audioResponse.ok) {
    throw new Error(`Failed to download audio: ${audioResponse.statusText}`)
  }

  const audioBlob = await audioResponse.blob()
  
  // Prepare form data for OpenAI Whisper API
  const formData = new FormData()
  formData.append('file', audioBlob, 'audio.mp3')
  formData.append('model', 'whisper-1')
  formData.append('language', language === 'he' ? 'he' : 'en')
  formData.append('response_format', 'verbose_json')
  formData.append('timestamp_granularities[]', 'word')
  
  if (enableSpeakerDiarization) {
    // Note: OpenAI Whisper doesn't support speaker diarization directly
    // We'll implement a basic speaker detection based on audio patterns
    formData.append('temperature', '0')
  }

  // Call OpenAI Whisper API
  const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openaiApiKey}`,
    },
    body: formData
  })

  if (!whisperResponse.ok) {
    const errorText = await whisperResponse.text()
    throw new Error(`Whisper API error: ${whisperResponse.status} - ${errorText}`)
  }

  const whisperResult = await whisperResponse.json()

  // Process the result and extract speaker information
  const speakers = await extractSpeakers(whisperResult, enableSpeakerDiarization)
  
  // Extract timestamps
  const timestamps = whisperResult.words?.map((word: any) => ({
    start: word.start,
    end: word.end,
    text: word.word
  })) || []

  return {
    text: whisperResult.text,
    speakers,
    timestamps,
    confidence: calculateAverageConfidence(whisperResult),
    language: whisperResult.language || language
  }
}

async function extractSpeakers(
  whisperResult: any,
  enableSpeakerDiarization: boolean
): Promise<SpeakerSegment[]> {
  
  if (!enableSpeakerDiarization || !whisperResult.segments) {
    // Return single speaker if diarization is disabled
    return [{
      speaker: 'Speaker_1',
      start_time: 0,
      end_time: whisperResult.segments?.[whisperResult.segments.length - 1]?.end || 0,
      text: whisperResult.text,
      confidence: calculateAverageConfidence(whisperResult)
    }]
  }

  // Basic speaker detection based on silence patterns and audio characteristics
  // This is a simplified implementation - for production, consider using specialized services
  const speakers: SpeakerSegment[] = []
  let currentSpeaker = 'Speaker_1'
  let speakerCount = 1

  for (const segment of whisperResult.segments) {
    // Simple heuristic: if there's a long pause (>2 seconds), assume speaker change
    const previousSegment = speakers[speakers.length - 1]
    if (previousSegment && segment.start - previousSegment.end_time > 2.0) {
      speakerCount = speakerCount === 1 ? 2 : 1
      currentSpeaker = `Speaker_${speakerCount}`
    }

    speakers.push({
      speaker: currentSpeaker,
      start_time: segment.start,
      end_time: segment.end,
      text: segment.text,
      confidence: segment.avg_logprob ? Math.exp(segment.avg_logprob) : 0.8
    })
  }

  return speakers
}

function calculateAverageConfidence(whisperResult: any): number {
  if (whisperResult.segments && whisperResult.segments.length > 0) {
    const totalConfidence = whisperResult.segments.reduce(
      (sum: number, segment: any) => sum + (segment.avg_logprob ? Math.exp(segment.avg_logprob) : 0.8),
      0
    )
    return totalConfidence / whisperResult.segments.length
  }
  return 0.8 // Default confidence
}