import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface AudioAnalysisRequest {
  callId: string;
  audioUrl?: string;
  analysisOptions?: {
    analyzeTone?: boolean;
    analyzeEmotions?: boolean;
    analyzeSpeechRate?: boolean;
    analyzeEnergyLevels?: boolean;
    analyzePauses?: boolean;
  };
}

interface ToneMetrics {
  salesperson: {
    confidence: number;
    enthusiasm: number;
    professionalism: number;
    clarity: number;
    pace: number;
  };
  customer: {
    engagement: number;
    satisfaction: number;
    interest: number;
    concern: number;
    receptiveness: number;
  };
}

interface EmotionData {
  timestamp: number;
  duration: number;
  speaker: string;
  emotions: {
    confidence: number;
    anxiety: number;
    enthusiasm: number;
    frustration: number;
    neutral: number;
  };
  dominant_emotion: string;
  intensity: number;
}

interface AudioFeatures {
  tone_analysis: ToneMetrics;
  emotion_detection: EmotionData[];
  speech_rate: number;
  energy_levels: Array<{
    timestamp: number;
    salesperson_energy: number;
    customer_energy: number;
  }>;
  pause_analysis: {
    total_pauses: number;
    avg_pause_duration: number;
    longest_pause: number;
    pause_distribution: Array<{
      timestamp: number;
      duration: number;
      speaker_before: string;
      speaker_after: string;
    }>;
  };
  voice_quality: {
    salesperson: {
      clarity: number;
      volume_consistency: number;
      pitch_variation: number;
      speaking_rate_consistency: number;
    };
    customer: {
      clarity: number;
      volume_consistency: number;
      pitch_variation: number;
      speaking_rate_consistency: number;
    };
  };
}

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
    const request: AudioAnalysisRequest = await req.json()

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

    // Get call information and transcription from database
    const { data: callData, error: callError } = await supabaseClient
      .from('sales_calls')
      .select(`
        *,
        call_transcriptions (*)
      `)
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

    // Check if transcription exists
    if (!callData.call_transcriptions || callData.call_transcriptions.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Transcription not found. Please run speech-to-text first.' }),
        { 
          status: 400, 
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
      .eq('processing_step', 'audio_analysis')

    // Use provided audioUrl or get from call data
    const audioUrl = request.audioUrl || callData.audio_url
    const transcription = callData.call_transcriptions[0]

    if (!audioUrl) {
      throw new Error('No audio URL available for analysis')
    }

    console.log(`Starting audio analysis for call ${request.callId}`)

    // Set default analysis options
    const options = {
      analyzeTone: true,
      analyzeEmotions: true,
      analyzeSpeechRate: true,
      analyzeEnergyLevels: true,
      analyzePauses: true,
      ...request.analysisOptions
    }

    // Perform audio analysis
    const audioFeatures = await performAudioAnalysis(
      audioUrl,
      transcription,
      options
    )

    // Save audio features to database
    const audioFeaturesData = {
      call_id: request.callId,
      tone_analysis: audioFeatures.tone_analysis,
      emotion_detection: audioFeatures.emotion_detection,
      speech_rate: audioFeatures.speech_rate,
      energy_levels: audioFeatures.energy_levels,
      pause_analysis: audioFeatures.pause_analysis,
      voice_quality: audioFeatures.voice_quality
    }

    const { error: insertError } = await supabaseClient
      .from('audio_features')
      .upsert(audioFeaturesData)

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
        .eq('processing_step', 'audio_analysis')

      return new Response(
        JSON.stringify({ 
          error: 'Failed to save audio analysis',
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
      .update({ status: 'audio_analyzed' })
      .eq('id', request.callId)

    // Mark audio analysis as completed in queue
    await supabaseClient
      .from('processing_queue')
      .update({ 
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('call_id', request.callId)
      .eq('processing_step', 'audio_analysis')

    // Add next processing step (AI analysis) to queue
    await supabaseClient
      .from('processing_queue')
      .insert({
        call_id: request.callId,
        processing_step: 'ai_analysis',
        status: 'pending',
        priority: 5
      })

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        callId: request.callId,
        analysis: {
          tone_summary: {
            salesperson_confidence: audioFeatures.tone_analysis.salesperson.confidence,
            customer_engagement: audioFeatures.tone_analysis.customer.engagement,
            overall_energy: audioFeatures.energy_levels.reduce((sum, e) => sum + e.salesperson_energy + e.customer_energy, 0) / (audioFeatures.energy_levels.length * 2)
          },
          emotion_summary: {
            dominant_emotions: audioFeatures.emotion_detection.map(e => e.dominant_emotion),
            emotion_changes: audioFeatures.emotion_detection.length,
            avg_intensity: audioFeatures.emotion_detection.reduce((sum, e) => sum + e.intensity, 0) / audioFeatures.emotion_detection.length
          },
          speech_metrics: {
            speech_rate: audioFeatures.speech_rate,
            pause_count: audioFeatures.pause_analysis.total_pauses,
            avg_pause_duration: audioFeatures.pause_analysis.avg_pause_duration
          }
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Audio analysis processing error:', error)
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

async function performAudioAnalysis(
  audioUrl: string,
  transcription: any,
  options: any
): Promise<AudioFeatures> {
  
  console.log('Starting comprehensive audio analysis...')

  // Download audio file for analysis
  const audioResponse = await fetch(audioUrl)
  if (!audioResponse.ok) {
    throw new Error(`Failed to download audio: ${audioResponse.statusText}`)
  }

  const audioBuffer = await audioResponse.arrayBuffer()
  
  // Initialize analysis results
  const audioFeatures: AudioFeatures = {
    tone_analysis: {
      salesperson: {
        confidence: 0,
        enthusiasm: 0,
        professionalism: 0,
        clarity: 0,
        pace: 0
      },
      customer: {
        engagement: 0,
        satisfaction: 0,
        interest: 0,
        concern: 0,
        receptiveness: 0
      }
    },
    emotion_detection: [],
    speech_rate: 0,
    energy_levels: [],
    pause_analysis: {
      total_pauses: 0,
      avg_pause_duration: 0,
      longest_pause: 0,
      pause_distribution: []
    },
    voice_quality: {
      salesperson: {
        clarity: 0,
        volume_consistency: 0,
        pitch_variation: 0,
        speaking_rate_consistency: 0
      },
      customer: {
        clarity: 0,
        volume_consistency: 0,
        pitch_variation: 0,
        speaking_rate_consistency: 0
      }
    }
  }

  // Analyze speech rate from transcription
  if (options.analyzeSpeechRate && transcription.timestamps) {
    audioFeatures.speech_rate = calculateSpeechRate(transcription.timestamps)
  }

  // Analyze pauses from transcription and speaker segments
  if (options.analyzePauses && transcription.speakers) {
    audioFeatures.pause_analysis = analyzePauses(transcription.speakers)
  }

  // Analyze tone using AI/ML approach (simplified implementation)
  if (options.analyzeTone) {
    audioFeatures.tone_analysis = await analyzeTone(transcription, audioBuffer)
  }

  // Analyze emotions using pattern recognition
  if (options.analyzeEmotions) {
    audioFeatures.emotion_detection = await analyzeEmotions(transcription, audioBuffer)
  }

  // Analyze energy levels throughout the call
  if (options.analyzeEnergyLevels) {
    audioFeatures.energy_levels = await analyzeEnergyLevels(transcription, audioBuffer)
  }

  // Analyze voice quality metrics
  audioFeatures.voice_quality = await analyzeVoiceQuality(transcription, audioBuffer)

  return audioFeatures
}

function calculateSpeechRate(timestamps: any[]): number {
  if (!timestamps || timestamps.length === 0) return 0

  const totalDuration = timestamps[timestamps.length - 1].end - timestamps[0].start
  const totalWords = timestamps.length
  
  // Words per minute
  return totalWords / (totalDuration / 60)
}

function analyzePauses(speakers: any[]): any {
  const pauses = []
  let totalPauseDuration = 0
  let longestPause = 0

  for (let i = 1; i < speakers.length; i++) {
    const pauseDuration = speakers[i].start_time - speakers[i - 1].end_time
    
    if (pauseDuration > 0.5) { // Consider pauses longer than 0.5 seconds
      pauses.push({
        timestamp: speakers[i - 1].end_time,
        duration: pauseDuration,
        speaker_before: speakers[i - 1].speaker,
        speaker_after: speakers[i].speaker
      })
      
      totalPauseDuration += pauseDuration
      longestPause = Math.max(longestPause, pauseDuration)
    }
  }

  return {
    total_pauses: pauses.length,
    avg_pause_duration: pauses.length > 0 ? totalPauseDuration / pauses.length : 0,
    longest_pause: longestPause,
    pause_distribution: pauses
  }
}

async function analyzeTone(transcription: any, audioBuffer: ArrayBuffer): Promise<ToneMetrics> {
  // Simplified tone analysis based on text patterns and basic audio characteristics
  // In production, you would use specialized audio analysis libraries or services
  
  const text = transcription.transcription_text.toLowerCase()
  const speakers = transcription.speakers || []
  
  // Basic sentiment analysis patterns
  const positiveWords = ['great', 'excellent', 'perfect', 'wonderful', 'amazing', 'fantastic', 'good', 'yes', 'sure', 'absolutely']
  const negativeWords = ['no', 'not', 'never', 'bad', 'terrible', 'awful', 'wrong', 'problem', 'issue', 'difficult']
  const questionWords = ['what', 'how', 'when', 'where', 'why', 'which', 'who']
  
  // Analyze salesperson tone
  const salespersonSegments = speakers.filter((s: any) => s.speaker === 'Speaker_1') // Assuming Speaker_1 is salesperson
  const salespersonText = salespersonSegments.map((s: any) => s.text).join(' ').toLowerCase()
  
  const salespersonPositive = positiveWords.filter(word => salespersonText.includes(word)).length
  const salespersonQuestions = questionWords.filter(word => salespersonText.includes(word)).length
  
  // Analyze customer tone
  const customerSegments = speakers.filter((s: any) => s.speaker === 'Speaker_2')
  const customerText = customerSegments.map((s: any) => s.text).join(' ').toLowerCase()
  
  const customerPositive = positiveWords.filter(word => customerText.includes(word)).length
  const customerNegative = negativeWords.filter(word => customerText.includes(word)).length

  return {
    salesperson: {
      confidence: Math.min(0.9, 0.5 + (salespersonPositive * 0.1) + (salespersonQuestions * 0.05)),
      enthusiasm: Math.min(0.9, 0.4 + (salespersonPositive * 0.15)),
      professionalism: Math.min(0.9, 0.6 + (salespersonQuestions * 0.1)),
      clarity: Math.min(0.9, 0.7), // Would need audio processing for real clarity analysis
      pace: Math.min(0.9, 0.6) // Would need speech rate analysis
    },
    customer: {
      engagement: Math.min(0.9, 0.5 + (customerSegments.length * 0.05)),
      satisfaction: Math.min(0.9, 0.5 + (customerPositive * 0.2) - (customerNegative * 0.1)),
      interest: Math.min(0.9, 0.5 + (customerPositive * 0.15)),
      concern: Math.max(0.1, customerNegative * 0.2),
      receptiveness: Math.min(0.9, 0.6 + (customerPositive * 0.1) - (customerNegative * 0.05))
    }
  }
}

async function analyzeEmotions(transcription: any, audioBuffer: ArrayBuffer): Promise<EmotionData[]> {
  // Simplified emotion detection based on text patterns and timing
  // In production, you would use specialized emotion recognition models
  
  const speakers = transcription.speakers || []
  const emotions: EmotionData[] = []
  
  const emotionPatterns = {
    confidence: ['sure', 'definitely', 'absolutely', 'certain', 'confident'],
    anxiety: ['worried', 'concerned', 'nervous', 'anxious', 'unsure'],
    enthusiasm: ['excited', 'great', 'amazing', 'fantastic', 'wonderful'],
    frustration: ['frustrated', 'annoyed', 'difficult', 'problem', 'issue'],
    neutral: ['okay', 'fine', 'alright', 'normal', 'standard']
  }
  
  for (const segment of speakers) {
    const text = segment.text.toLowerCase()
    const emotionScores = {
      confidence: 0,
      anxiety: 0,
      enthusiasm: 0,
      frustration: 0,
      neutral: 0.5 // Default neutral baseline
    }
    
    // Calculate emotion scores based on word patterns
    for (const [emotion, words] of Object.entries(emotionPatterns)) {
      const matches = words.filter(word => text.includes(word)).length
      emotionScores[emotion as keyof typeof emotionScores] += matches * 0.3
    }
    
    // Normalize scores
    const total = Object.values(emotionScores).reduce((sum, score) => sum + score, 0)
    if (total > 0) {
      for (const emotion in emotionScores) {
        emotionScores[emotion as keyof typeof emotionScores] /= total
      }
    }
    
    // Find dominant emotion
    const dominantEmotion = Object.entries(emotionScores)
      .reduce((max, [emotion, score]) => score > max[1] ? [emotion, score] : max, ['neutral', 0])[0]
    
    emotions.push({
      timestamp: segment.start_time,
      duration: segment.end_time - segment.start_time,
      speaker: segment.speaker,
      emotions: emotionScores,
      dominant_emotion: dominantEmotion,
      intensity: Math.max(...Object.values(emotionScores))
    })
  }
  
  return emotions
}

async function analyzeEnergyLevels(transcription: any, audioBuffer: ArrayBuffer): Promise<Array<{timestamp: number, salesperson_energy: number, customer_energy: number}>> {
  // Simplified energy level analysis
  // In production, you would analyze actual audio amplitude and frequency characteristics
  
  const speakers = transcription.speakers || []
  const energyLevels = []
  
  // Group segments by time windows (e.g., every 10 seconds)
  const timeWindow = 10 // seconds
  const duration = speakers.length > 0 ? speakers[speakers.length - 1].end_time : 0
  
  for (let time = 0; time < duration; time += timeWindow) {
    const windowSegments = speakers.filter((s: any) => 
      s.start_time >= time && s.start_time < time + timeWindow
    )
    
    let salespersonEnergy = 0.5 // baseline
    let customerEnergy = 0.5 // baseline
    
    for (const segment of windowSegments) {
      // Simple heuristic: longer segments and more words indicate higher energy
      const segmentEnergy = Math.min(0.9, 0.3 + (segment.text.split(' ').length * 0.05))
      
      if (segment.speaker === 'Speaker_1') {
        salespersonEnergy = Math.max(salespersonEnergy, segmentEnergy)
      } else {
        customerEnergy = Math.max(customerEnergy, segmentEnergy)
      }
    }
    
    energyLevels.push({
      timestamp: time,
      salesperson_energy: salespersonEnergy,
      customer_energy: customerEnergy
    })
  }
  
  return energyLevels
}

async function analyzeVoiceQuality(transcription: any, audioBuffer: ArrayBuffer): Promise<any> {
  // Simplified voice quality analysis
  // In production, you would analyze actual audio characteristics like pitch, volume, clarity
  
  const speakers = transcription.speakers || []
  
  // Basic analysis based on transcription confidence and segment characteristics
  const salespersonSegments = speakers.filter((s: any) => s.speaker === 'Speaker_1')
  const customerSegments = speakers.filter((s: any) => s.speaker === 'Speaker_2')
  
  const analyzeSpeakerQuality = (segments: any[]) => {
    if (segments.length === 0) return { clarity: 0.5, volume_consistency: 0.5, pitch_variation: 0.5, speaking_rate_consistency: 0.5 }
    
    const avgConfidence = segments.reduce((sum, s) => sum + (s.confidence || 0.8), 0) / segments.length
    const avgSegmentLength = segments.reduce((sum, s) => sum + (s.end_time - s.start_time), 0) / segments.length
    
    return {
      clarity: Math.min(0.9, avgConfidence),
      volume_consistency: Math.min(0.9, 0.6 + (avgConfidence * 0.2)),
      pitch_variation: Math.min(0.9, 0.5 + (avgSegmentLength * 0.1)),
      speaking_rate_consistency: Math.min(0.9, 0.7)
    }
  }
  
  return {
    salesperson: analyzeSpeakerQuality(salespersonSegments),
    customer: analyzeSpeakerQuality(customerSegments)
  }
}