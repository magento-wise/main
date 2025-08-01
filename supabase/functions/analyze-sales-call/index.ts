import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface SalesAnalysisRequest {
  callId: string;
  analysisOptions?: {
    analyzeSalesTechniques?: boolean;
    analyzeObjectionHandling?: boolean;
    analyzeCustomerSentiment?: boolean;
    analyzeConversationFlow?: boolean;
    identifyKeyMoments?: boolean;
  };
}

interface SalesTechnique {
  technique: string;
  description: string;
  timestamp: number;
  duration: number;
  effectiveness_score: number;
  context: string;
  speaker: string;
}

interface ObjectionHandling {
  objection: string;
  objection_type: string;
  timestamp: number;
  customer_concern: string;
  salesperson_response: string;
  handling_technique: string;
  effectiveness_score: number;
  resolution_status: 'resolved' | 'partially_resolved' | 'unresolved';
}

interface CustomerSentiment {
  overall_sentiment: 'positive' | 'neutral' | 'negative';
  sentiment_score: number;
  sentiment_progression: Array<{
    timestamp: number;
    sentiment: 'positive' | 'neutral' | 'negative';
    score: number;
    trigger: string;
  }>;
  key_sentiment_drivers: string[];
}

interface ConversationFlow {
  structure_score: number;
  phases: Array<{
    phase: 'opening' | 'discovery' | 'presentation' | 'objection_handling' | 'closing';
    start_time: number;
    end_time: number;
    effectiveness: number;
    key_points: string[];
  }>;
  talk_time_ratio: {
    salesperson: number;
    customer: number;
  };
  question_to_statement_ratio: number;
}

interface KeyMoment {
  timestamp: number;
  duration: number;
  moment_type: 'breakthrough' | 'objection' | 'buying_signal' | 'concern' | 'decision_point';
  description: string;
  impact_score: number;
  context: string;
  recommended_action: string;
}

interface CallAnalysis {
  overall_score: number;
  sales_techniques: SalesTechnique[];
  objection_handling: ObjectionHandling[];
  customer_sentiment: CustomerSentiment;
  conversation_flow: ConversationFlow;
  key_moments: KeyMoment[];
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
    const request: SalesAnalysisRequest = await req.json()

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

    // Get call data with transcription and audio features
    const { data: callData, error: callError } = await supabaseClient
      .from('sales_calls')
      .select(`
        *,
        call_transcriptions (*),
        audio_features (*)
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

    // Check prerequisites
    if (!callData.call_transcriptions || callData.call_transcriptions.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Transcription not found. Please run speech-to-text first.' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    if (!callData.audio_features || callData.audio_features.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Audio features not found. Please run audio analysis first.' }),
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
      .eq('processing_step', 'ai_analysis')

    console.log(`Starting AI analysis for call ${request.callId}`)

    // Set default analysis options
    const options = {
      analyzeSalesTechniques: true,
      analyzeObjectionHandling: true,
      analyzeCustomerSentiment: true,
      analyzeConversationFlow: true,
      identifyKeyMoments: true,
      ...request.analysisOptions
    }

    const transcription = callData.call_transcriptions[0]
    const audioFeatures = callData.audio_features[0]

    // Perform comprehensive AI analysis
    const analysis = await performAIAnalysis(
      transcription,
      audioFeatures,
      callData,
      options
    )

    // Save analysis results to database
    const analysisData = {
      call_id: request.callId,
      overall_score: analysis.overall_score,
      sales_techniques: analysis.sales_techniques,
      objection_handling: analysis.objection_handling,
      customer_sentiment: analysis.customer_sentiment,
      conversation_flow: analysis.conversation_flow,
      key_moments: analysis.key_moments
    }

    const { error: insertError } = await supabaseClient
      .from('call_analyses')
      .upsert(analysisData)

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
        .eq('processing_step', 'ai_analysis')

      return new Response(
        JSON.stringify({ 
          error: 'Failed to save analysis results',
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
      .update({ status: 'analyzed' })
      .eq('id', request.callId)

    // Mark AI analysis as completed in queue
    await supabaseClient
      .from('processing_queue')
      .update({ 
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('call_id', request.callId)
      .eq('processing_step', 'ai_analysis')

    // Add next processing step (generate_recommendations) to queue
    await supabaseClient
      .from('processing_queue')
      .insert({
        call_id: request.callId,
        processing_step: 'generate_recommendations',
        status: 'pending',
        priority: 5
      })

    // Return success response with analysis summary
    return new Response(
      JSON.stringify({
        success: true,
        callId: request.callId,
        analysis: {
          overall_score: analysis.overall_score,
          summary: {
            techniques_identified: analysis.sales_techniques.length,
            objections_handled: analysis.objection_handling.length,
            customer_sentiment: analysis.customer_sentiment.overall_sentiment,
            key_moments: analysis.key_moments.length,
            conversation_structure: analysis.conversation_flow.structure_score
          },
          top_techniques: analysis.sales_techniques
            .sort((a, b) => b.effectiveness_score - a.effectiveness_score)
            .slice(0, 3)
            .map(t => ({ technique: t.technique, score: t.effectiveness_score })),
          sentiment_trend: analysis.customer_sentiment.sentiment_progression.length > 0 
            ? analysis.customer_sentiment.sentiment_progression[analysis.customer_sentiment.sentiment_progression.length - 1].sentiment
            : 'neutral'
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('AI analysis processing error:', error)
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

async function performAIAnalysis(
  transcription: any,
  audioFeatures: any,
  callData: any,
  options: any
): Promise<CallAnalysis> {
  
  console.log('Starting comprehensive AI analysis...')

  const analysis: CallAnalysis = {
    overall_score: 0,
    sales_techniques: [],
    objection_handling: [],
    customer_sentiment: {
      overall_sentiment: 'neutral',
      sentiment_score: 0.5,
      sentiment_progression: [],
      key_sentiment_drivers: []
    },
    conversation_flow: {
      structure_score: 0,
      phases: [],
      talk_time_ratio: { salesperson: 0.5, customer: 0.5 },
      question_to_statement_ratio: 0
    },
    key_moments: []
  }

  const speakers = transcription.speakers || []
  const text = transcription.transcription_text || ''

  // Analyze sales techniques
  if (options.analyzeSalesTechniques) {
    analysis.sales_techniques = await analyzeSalesTechniques(speakers, audioFeatures)
  }

  // Analyze objection handling
  if (options.analyzeObjectionHandling) {
    analysis.objection_handling = await analyzeObjectionHandling(speakers)
  }

  // Analyze customer sentiment
  if (options.analyzeCustomerSentiment) {
    analysis.customer_sentiment = await analyzeCustomerSentiment(speakers, audioFeatures)
  }

  // Analyze conversation flow
  if (options.analyzeConversationFlow) {
    analysis.conversation_flow = await analyzeConversationFlow(speakers, callData.duration_seconds)
  }

  // Identify key moments
  if (options.identifyKeyMoments) {
    analysis.key_moments = await identifyKeyMoments(speakers, audioFeatures)
  }

  // Calculate overall score
  analysis.overall_score = calculateOverallScore(analysis)

  return analysis
}

async function analyzeSalesTechniques(speakers: any[], audioFeatures: any): Promise<SalesTechnique[]> {
  const techniques: SalesTechnique[] = []

  // Define sales technique patterns
  const techniquePatterns = {
    'Open-Ended Questions': {
      patterns: ['what', 'how', 'why', 'when', 'where', 'tell me about', 'describe', 'explain'],
      description: 'Using open-ended questions to gather information'
    },
    'Active Listening': {
      patterns: ['i understand', 'i see', 'that makes sense', 'let me make sure', 'so what you\'re saying'],
      description: 'Demonstrating active listening and understanding'
    },
    'Value Proposition': {
      patterns: ['benefit', 'advantage', 'value', 'save', 'improve', 'increase', 'reduce', 'solution'],
      description: 'Presenting value and benefits to the customer'
    },
    'Social Proof': {
      patterns: ['other customers', 'clients like you', 'similar companies', 'case study', 'testimonial'],
      description: 'Using social proof to build credibility'
    },
    'Urgency Creation': {
      patterns: ['limited time', 'special offer', 'deadline', 'act now', 'while supplies last'],
      description: 'Creating urgency to encourage decision making'
    },
    'Assumptive Close': {
      patterns: ['when we start', 'once you begin', 'after implementation', 'your first month'],
      description: 'Using assumptive language to guide toward closing'
    },
    'Trial Close': {
      patterns: ['how does that sound', 'what do you think', 'does this make sense', 'are you comfortable'],
      description: 'Testing customer readiness to move forward'
    },
    'Objection Prevention': {
      patterns: ['you might be thinking', 'some people worry', 'a common concern', 'let me address'],
      description: 'Proactively addressing potential objections'
    }
  }

  // Analyze salesperson segments for techniques
  const salespersonSegments = speakers.filter(s => s.speaker === 'Speaker_1')

  for (const segment of salespersonSegments) {
    const text = segment.text.toLowerCase()

    for (const [techniqueName, techniqueData] of Object.entries(techniquePatterns)) {
      const matches = techniqueData.patterns.filter(pattern => text.includes(pattern))
      
      if (matches.length > 0) {
        // Calculate effectiveness based on customer response and audio features
        const effectiveness = calculateTechniqueEffectiveness(
          segment,
          salespersonSegments,
          speakers,
          audioFeatures
        )

        techniques.push({
          technique: techniqueName,
          description: techniqueData.description,
          timestamp: segment.start_time,
          duration: segment.end_time - segment.start_time,
          effectiveness_score: effectiveness,
          context: segment.text,
          speaker: segment.speaker
        })
      }
    }
  }

  return techniques
}

async function analyzeObjectionHandling(speakers: any[]): Promise<ObjectionHandling[]> {
  const objections: ObjectionHandling[] = []

  // Define objection patterns
  const objectionPatterns = {
    'Price Objection': ['too expensive', 'cost too much', 'budget', 'price', 'afford', 'cheaper'],
    'Time Objection': ['no time', 'busy', 'later', 'not now', 'timing'],
    'Authority Objection': ['need to check', 'ask my boss', 'decision maker', 'not my decision'],
    'Need Objection': ['don\'t need', 'not necessary', 'already have', 'satisfied with current'],
    'Trust Objection': ['not sure', 'skeptical', 'doubt', 'concerned about', 'worried'],
    'Feature Objection': ['doesn\'t have', 'missing', 'need more', 'not enough']
  }

  const customerSegments = speakers.filter(s => s.speaker === 'Speaker_2')
  const salespersonSegments = speakers.filter(s => s.speaker === 'Speaker_1')

  for (let i = 0; i < customerSegments.length; i++) {
    const customerSegment = customerSegments[i]
    const text = customerSegment.text.toLowerCase()

    // Check for objection patterns
    for (const [objectionType, patterns] of Object.entries(objectionPatterns)) {
      const matches = patterns.filter(pattern => text.includes(pattern))
      
      if (matches.length > 0) {
        // Find the salesperson's response
        const responseSegment = salespersonSegments.find(s => 
          s.start_time > customerSegment.end_time && 
          s.start_time < customerSegment.end_time + 30 // Within 30 seconds
        )

        if (responseSegment) {
          const handlingTechnique = identifyHandlingTechnique(responseSegment.text)
          const effectiveness = calculateObjectionHandlingEffectiveness(
            customerSegment,
            responseSegment,
            speakers
          )

          objections.push({
            objection: customerSegment.text,
            objection_type: objectionType,
            timestamp: customerSegment.start_time,
            customer_concern: matches.join(', '),
            salesperson_response: responseSegment.text,
            handling_technique: handlingTechnique,
            effectiveness_score: effectiveness,
            resolution_status: effectiveness > 0.7 ? 'resolved' : 
                             effectiveness > 0.4 ? 'partially_resolved' : 'unresolved'
          })
        }
      }
    }
  }

  return objections
}

async function analyzeCustomerSentiment(speakers: any[], audioFeatures: any): Promise<CustomerSentiment> {
  const customerSegments = speakers.filter(s => s.speaker === 'Speaker_2')
  
  // Sentiment analysis patterns
  const positiveWords = ['great', 'excellent', 'perfect', 'love', 'amazing', 'fantastic', 'yes', 'absolutely', 'definitely']
  const negativeWords = ['no', 'not', 'never', 'bad', 'terrible', 'awful', 'wrong', 'problem', 'issue', 'concerned']
  const neutralWords = ['okay', 'fine', 'alright', 'maybe', 'perhaps', 'consider']

  let overallPositive = 0
  let overallNegative = 0
  let overallNeutral = 0

  const sentimentProgression = []
  const sentimentDrivers = new Set<string>()

  for (const segment of customerSegments) {
    const text = segment.text.toLowerCase()
    
    const positiveMatches = positiveWords.filter(word => text.includes(word))
    const negativeMatches = negativeWords.filter(word => text.includes(word))
    const neutralMatches = neutralWords.filter(word => text.includes(word))

    let segmentSentiment: 'positive' | 'neutral' | 'negative' = 'neutral'
    let sentimentScore = 0.5

    if (positiveMatches.length > negativeMatches.length) {
      segmentSentiment = 'positive'
      sentimentScore = 0.5 + (positiveMatches.length * 0.15)
      overallPositive += positiveMatches.length
      positiveMatches.forEach(word => sentimentDrivers.add(word))
    } else if (negativeMatches.length > positiveMatches.length) {
      segmentSentiment = 'negative'
      sentimentScore = 0.5 - (negativeMatches.length * 0.15)
      overallNegative += negativeMatches.length
      negativeMatches.forEach(word => sentimentDrivers.add(word))
    } else {
      overallNeutral += 1
    }

    sentimentProgression.push({
      timestamp: segment.start_time,
      sentiment: segmentSentiment,
      score: Math.max(0, Math.min(1, sentimentScore)),
      trigger: positiveMatches.concat(negativeMatches).join(', ') || 'neutral language'
    })
  }

  // Calculate overall sentiment
  const totalSentimentIndicators = overallPositive + overallNegative + overallNeutral
  let overallSentiment: 'positive' | 'neutral' | 'negative' = 'neutral'
  let overallScore = 0.5

  if (overallPositive > overallNegative && overallPositive > overallNeutral) {
    overallSentiment = 'positive'
    overallScore = 0.5 + (overallPositive / totalSentimentIndicators) * 0.5
  } else if (overallNegative > overallPositive && overallNegative > overallNeutral) {
    overallSentiment = 'negative'
    overallScore = 0.5 - (overallNegative / totalSentimentIndicators) * 0.5
  }

  return {
    overall_sentiment: overallSentiment,
    sentiment_score: Math.max(0, Math.min(1, overallScore)),
    sentiment_progression: sentimentProgression,
    key_sentiment_drivers: Array.from(sentimentDrivers)
  }
}

async function analyzeConversationFlow(speakers: any[], duration: number): Promise<ConversationFlow> {
  // Calculate talk time ratio
  const salespersonTime = speakers
    .filter(s => s.speaker === 'Speaker_1')
    .reduce((total, s) => total + (s.end_time - s.start_time), 0)
  
  const customerTime = speakers
    .filter(s => s.speaker === 'Speaker_2')
    .reduce((total, s) => total + (s.end_time - s.start_time), 0)

  const totalTalkTime = salespersonTime + customerTime
  
  // Identify conversation phases
  const phases = identifyConversationPhases(speakers, duration)
  
  // Calculate question to statement ratio
  const salespersonSegments = speakers.filter(s => s.speaker === 'Speaker_1')
  const questions = salespersonSegments.filter(s => s.text.includes('?')).length
  const statements = salespersonSegments.length - questions
  const questionRatio = statements > 0 ? questions / statements : 0

  // Calculate structure score based on phase progression and balance
  const structureScore = calculateStructureScore(phases, salespersonTime / totalTalkTime, questionRatio)

  return {
    structure_score: structureScore,
    phases: phases,
    talk_time_ratio: {
      salesperson: salespersonTime / totalTalkTime,
      customer: customerTime / totalTalkTime
    },
    question_to_statement_ratio: questionRatio
  }
}

async function identifyKeyMoments(speakers: any[], audioFeatures: any): Promise<KeyMoment[]> {
  const keyMoments: KeyMoment[] = []

  // Define moment patterns
  const momentPatterns = {
    'buying_signal': ['interested', 'sounds good', 'when can we start', 'how much', 'what\'s the next step'],
    'objection': ['but', 'however', 'concerned', 'worried', 'problem', 'issue'],
    'breakthrough': ['i see', 'that makes sense', 'i understand', 'exactly what we need'],
    'concern': ['not sure', 'hesitant', 'doubt', 'risk', 'what if'],
    'decision_point': ['need to decide', 'think about it', 'discuss with team', 'ready to move forward']
  }

  for (const segment of speakers) {
    const text = segment.text.toLowerCase()

    for (const [momentType, patterns] of Object.entries(momentPatterns)) {
      const matches = patterns.filter(pattern => text.includes(pattern))
      
      if (matches.length > 0) {
        const impact = calculateMomentImpact(segment, speakers, audioFeatures)
        const recommendation = generateMomentRecommendation(momentType as any, segment, impact)

        keyMoments.push({
          timestamp: segment.start_time,
          duration: segment.end_time - segment.start_time,
          moment_type: momentType as any,
          description: `${momentType.replace('_', ' ')} detected: ${matches.join(', ')}`,
          impact_score: impact,
          context: segment.text,
          recommended_action: recommendation
        })
      }
    }
  }

  return keyMoments.sort((a, b) => b.impact_score - a.impact_score)
}

// Helper functions
function calculateTechniqueEffectiveness(
  segment: any,
  salespersonSegments: any[],
  allSpeakers: any[],
  audioFeatures: any
): number {
  // Base effectiveness
  let effectiveness = 0.5

  // Check customer response after technique
  const nextCustomerSegment = allSpeakers.find(s => 
    s.speaker === 'Speaker_2' && s.start_time > segment.end_time
  )

  if (nextCustomerSegment) {
    const responseText = nextCustomerSegment.text.toLowerCase()
    const positiveResponses = ['yes', 'good', 'interesting', 'tell me more', 'sounds good']
    const negativeResponses = ['no', 'not interested', 'don\'t think so', 'not for us']

    if (positiveResponses.some(phrase => responseText.includes(phrase))) {
      effectiveness += 0.3
    } else if (negativeResponses.some(phrase => responseText.includes(phrase))) {
      effectiveness -= 0.2
    }
  }

  // Factor in audio features if available
  if (audioFeatures && audioFeatures.tone_analysis) {
    effectiveness += (audioFeatures.tone_analysis.salesperson.confidence - 0.5) * 0.2
  }

  return Math.max(0.1, Math.min(0.9, effectiveness))
}

function calculateObjectionHandlingEffectiveness(
  objectionSegment: any,
  responseSegment: any,
  allSpeakers: any[]
): number {
  let effectiveness = 0.5

  const responseText = responseSegment.text.toLowerCase()
  
  // Good handling techniques
  const goodTechniques = ['understand', 'appreciate', 'let me explain', 'good point', 'many clients']
  const poorTechniques = ['no', 'wrong', 'that\'s not true', 'you\'re mistaken']

  if (goodTechniques.some(phrase => responseText.includes(phrase))) {
    effectiveness += 0.3
  } else if (poorTechniques.some(phrase => responseText.includes(phrase))) {
    effectiveness -= 0.3
  }

  // Check customer's follow-up response
  const followUpSegment = allSpeakers.find(s => 
    s.speaker === 'Speaker_2' && s.start_time > responseSegment.end_time
  )

  if (followUpSegment) {
    const followUpText = followUpSegment.text.toLowerCase()
    if (['okay', 'i see', 'makes sense', 'good point'].some(phrase => followUpText.includes(phrase))) {
      effectiveness += 0.2
    }
  }

  return Math.max(0.1, Math.min(0.9, effectiveness))
}

function identifyHandlingTechnique(responseText: string): string {
  const text = responseText.toLowerCase()
  
  if (text.includes('understand') || text.includes('appreciate')) return 'Empathy'
  if (text.includes('let me explain') || text.includes('here\'s why')) return 'Education'
  if (text.includes('other clients') || text.includes('similar situation')) return 'Social Proof'
  if (text.includes('what if') || text.includes('suppose')) return 'Reframing'
  if (text.includes('good point') || text.includes('valid concern')) return 'Acknowledgment'
  
  return 'Direct Response'
}

function identifyConversationPhases(speakers: any[], duration: number): any[] {
  const phases = []
  const totalDuration = duration || (speakers.length > 0 ? speakers[speakers.length - 1].end_time : 0)
  
  // Simple phase identification based on conversation patterns
  const phaseIndicators = {
    opening: ['hello', 'hi', 'good morning', 'thanks for', 'appreciate your time'],
    discovery: ['tell me about', 'what', 'how', 'why', 'current situation', 'challenges'],
    presentation: ['our solution', 'we offer', 'features', 'benefits', 'this will help'],
    objection_handling: ['but', 'however', 'concerned', 'understand your concern'],
    closing: ['next steps', 'move forward', 'get started', 'sign up', 'agreement']
  }

  let currentPhase = 'opening'
  let phaseStart = 0

  for (let i = 0; i < speakers.length; i++) {
    const segment = speakers[i]
    const text = segment.text.toLowerCase()

    for (const [phase, indicators] of Object.entries(phaseIndicators)) {
      if (indicators.some(indicator => text.includes(indicator)) && phase !== currentPhase) {
        // End current phase
        phases.push({
          phase: currentPhase as any,
          start_time: phaseStart,
          end_time: segment.start_time,
          effectiveness: 0.7, // Default effectiveness
          key_points: []
        })

        // Start new phase
        currentPhase = phase
        phaseStart = segment.start_time
        break
      }
    }
  }

  // Add final phase
  phases.push({
    phase: currentPhase as any,
    start_time: phaseStart,
    end_time: totalDuration,
    effectiveness: 0.7,
    key_points: []
  })

  return phases
}

function calculateStructureScore(phases: any[], talkRatio: number, questionRatio: number): number {
  let score = 0.5

  // Good structure has all phases
  const expectedPhases = ['opening', 'discovery', 'presentation', 'closing']
  const presentPhases = phases.map(p => p.phase)
  const phaseScore = expectedPhases.filter(p => presentPhases.includes(p)).length / expectedPhases.length
  
  score += (phaseScore - 0.5) * 0.3

  // Good talk ratio (salesperson should talk 60-70%)
  const idealRatio = 0.65
  const ratioScore = 1 - Math.abs(talkRatio - idealRatio) / idealRatio
  score += (ratioScore - 0.5) * 0.2

  // Good question ratio (should ask questions)
  score += Math.min(questionRatio * 0.1, 0.2)

  return Math.max(0.1, Math.min(0.9, score))
}

function calculateMomentImpact(segment: any, speakers: any[], audioFeatures: any): number {
  let impact = 0.5

  // Higher impact for customer segments
  if (segment.speaker === 'Speaker_2') {
    impact += 0.2
  }

  // Factor in audio features
  if (audioFeatures && audioFeatures.emotion_detection) {
    const emotions = audioFeatures.emotion_detection.find((e: any) => 
      Math.abs(e.timestamp - segment.start_time) < 5
    )
    if (emotions && emotions.intensity > 0.7) {
      impact += 0.2
    }
  }

  return Math.max(0.1, Math.min(0.9, impact))
}

function generateMomentRecommendation(momentType: string, segment: any, impact: number): string {
  const recommendations = {
    buying_signal: 'Capitalize on this interest by asking for commitment or next steps',
    objection: 'Address this concern with empathy and provide specific solutions',
    breakthrough: 'Build on this understanding to move toward closing',
    concern: 'Acknowledge the concern and provide reassurance with evidence',
    decision_point: 'Guide the customer toward a decision with clear next steps'
  }

  return recommendations[momentType as keyof typeof recommendations] || 'Monitor this moment for follow-up'
}

function calculateOverallScore(analysis: CallAnalysis): number {
  let score = 0

  // Technique effectiveness (30%)
  const avgTechniqueScore = analysis.sales_techniques.length > 0
    ? analysis.sales_techniques.reduce((sum, t) => sum + t.effectiveness_score, 0) / analysis.sales_techniques.length
    : 0.5
  score += avgTechniqueScore * 0.3

  // Objection handling (25%)
  const objectionScore = analysis.objection_handling.length > 0
    ? analysis.objection_handling.reduce((sum, o) => sum + o.effectiveness_score, 0) / analysis.objection_handling.length
    : 0.5
  score += objectionScore * 0.25

  // Customer sentiment (25%)
  score += analysis.customer_sentiment.sentiment_score * 0.25

  // Conversation structure (20%)
  score += analysis.conversation_flow.structure_score * 0.2

  return Math.max(1, Math.min(10, Math.round(score * 10)))
}