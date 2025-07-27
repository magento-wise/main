import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface RecommendationRequest {
  callId: string;
  maxRecommendations?: number;
  focusAreas?: string[];
}

interface Recommendation {
  id: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  category: 'technique' | 'objection_handling' | 'communication' | 'closing' | 'discovery';
  specific_example: string;
  suggested_improvement: string;
  impact_score: number;
  actionable_steps: string[];
  related_timestamp?: number;
}

interface RecommendationSet {
  recommendations: Recommendation[];
  priority_order: number[];
  improvement_areas: string[];
  suggested_phrases: Array<{
    context: string;
    current_phrase: string;
    suggested_phrase: string;
    reason: string;
  }>;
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
    const request: RecommendationRequest = await req.json()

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

    // Get comprehensive call data
    const { data: callData, error: callError } = await supabaseClient
      .from('sales_calls')
      .select(`
        *,
        call_transcriptions (*),
        audio_features (*),
        call_analyses (*)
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
    if (!callData.call_analyses || callData.call_analyses.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Call analysis not found. Please run AI analysis first.' }),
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
      .eq('processing_step', 'recommendations')

    console.log(`Generating recommendations for call ${request.callId}`)

    const transcription = callData.call_transcriptions[0]
    const audioFeatures = callData.audio_features[0]
    const analysis = callData.call_analyses[0]

    // Generate comprehensive recommendations
    const recommendationSet = await generateRecommendations(
      transcription,
      audioFeatures,
      analysis,
      callData,
      {
        maxRecommendations: request.maxRecommendations || 5,
        focusAreas: request.focusAreas || []
      }
    )

    // Save recommendations to database
    const recommendationsData = {
      call_id: request.callId,
      analysis_id: analysis.id,
      recommendations: recommendationSet.recommendations,
      priority_order: recommendationSet.priority_order,
      improvement_areas: recommendationSet.improvement_areas,
      suggested_phrases: recommendationSet.suggested_phrases
    }

    const { error: insertError } = await supabaseClient
      .from('call_recommendations')
      .upsert(recommendationsData)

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
        .eq('processing_step', 'recommendations')

      return new Response(
        JSON.stringify({ 
          error: 'Failed to save recommendations',
          details: insertError.message 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Update call status to completed
    await supabaseClient
      .from('sales_calls')
      .update({ status: 'completed' })
      .eq('id', request.callId)

    // Mark recommendations as completed in queue
    await supabaseClient
      .from('processing_queue')
      .update({ 
        status: 'completed',
        completed_at: new Date().toISOString()
      })
      .eq('call_id', request.callId)
      .eq('processing_step', 'recommendations')

    // Return success response with recommendations summary
    return new Response(
      JSON.stringify({
        success: true,
        callId: request.callId,
        recommendations: {
          total_count: recommendationSet.recommendations.length,
          high_priority: recommendationSet.recommendations.filter(r => r.priority === 'high').length,
          improvement_areas: recommendationSet.improvement_areas,
          top_recommendations: recommendationSet.recommendations
            .sort((a, b) => b.impact_score - a.impact_score)
            .slice(0, 3)
            .map(r => ({
              title: r.title,
              category: r.category,
              priority: r.priority,
              impact_score: r.impact_score
            })),
          suggested_phrases_count: recommendationSet.suggested_phrases.length
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Recommendations generation error:', error)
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

async function generateRecommendations(
  transcription: any,
  audioFeatures: any,
  analysis: any,
  callData: any,
  options: { maxRecommendations: number; focusAreas: string[] }
): Promise<RecommendationSet> {
  
  console.log('Generating personalized recommendations...')

  const recommendations: Recommendation[] = []
  const improvementAreas: string[] = []
  const suggestedPhrases: any[] = []

  // Analyze performance gaps and generate targeted recommendations
  await analyzeAndRecommend(
    'sales_techniques',
    analysis.sales_techniques,
    transcription,
    audioFeatures,
    recommendations,
    improvementAreas,
    suggestedPhrases
  )

  await analyzeAndRecommend(
    'objection_handling',
    analysis.objection_handling,
    transcription,
    audioFeatures,
    recommendations,
    improvementAreas,
    suggestedPhrases
  )

  await analyzeAndRecommend(
    'customer_sentiment',
    analysis.customer_sentiment,
    transcription,
    audioFeatures,
    recommendations,
    improvementAreas,
    suggestedPhrases
  )

  await analyzeAndRecommend(
    'conversation_flow',
    analysis.conversation_flow,
    transcription,
    audioFeatures,
    recommendations,
    improvementAreas,
    suggestedPhrases
  )

  await analyzeAndRecommend(
    'key_moments',
    analysis.key_moments,
    transcription,
    audioFeatures,
    recommendations,
    improvementAreas,
    suggestedPhrases
  )

  // Filter and prioritize recommendations
  const filteredRecommendations = filterRecommendations(
    recommendations,
    options.maxRecommendations,
    options.focusAreas
  )

  // Generate priority order
  const priorityOrder = filteredRecommendations
    .map((_, index) => index)
    .sort((a, b) => {
      const recA = filteredRecommendations[a]
      const recB = filteredRecommendations[b]
      
      // Sort by priority (high > medium > low) then by impact score
      const priorityWeight = { high: 3, medium: 2, low: 1 }
      const priorityDiff = priorityWeight[recB.priority] - priorityWeight[recA.priority]
      
      if (priorityDiff !== 0) return priorityDiff
      return recB.impact_score - recA.impact_score
    })

  return {
    recommendations: filteredRecommendations,
    priority_order: priorityOrder,
    improvement_areas: [...new Set(improvementAreas)],
    suggested_phrases: suggestedPhrases
  }
}

async function analyzeAndRecommend(
  analysisType: string,
  analysisData: any,
  transcription: any,
  audioFeatures: any,
  recommendations: Recommendation[],
  improvementAreas: string[],
  suggestedPhrases: any[]
): Promise<void> {

  switch (analysisType) {
    case 'sales_techniques':
      await analyzeSalesTechniquesForRecommendations(
        analysisData,
        transcription,
        recommendations,
        improvementAreas,
        suggestedPhrases
      )
      break

    case 'objection_handling':
      await analyzeObjectionHandlingForRecommendations(
        analysisData,
        transcription,
        recommendations,
        improvementAreas,
        suggestedPhrases
      )
      break

    case 'customer_sentiment':
      await analyzeSentimentForRecommendations(
        analysisData,
        transcription,
        audioFeatures,
        recommendations,
        improvementAreas,
        suggestedPhrases
      )
      break

    case 'conversation_flow':
      await analyzeFlowForRecommendations(
        analysisData,
        transcription,
        recommendations,
        improvementAreas,
        suggestedPhrases
      )
      break

    case 'key_moments':
      await analyzeKeyMomentsForRecommendations(
        analysisData,
        transcription,
        recommendations,
        improvementAreas,
        suggestedPhrases
      )
      break
  }
}

async function analyzeSalesTechniquesForRecommendations(
  techniques: any[],
  transcription: any,
  recommendations: Recommendation[],
  improvementAreas: string[],
  suggestedPhrases: any[]
): Promise<void> {

  // Identify missing or underperforming techniques
  const expectedTechniques = [
    'Open-Ended Questions',
    'Active Listening', 
    'Value Proposition',
    'Social Proof',
    'Trial Close'
  ]

  const usedTechniques = techniques.map(t => t.technique)
  const missingTechniques = expectedTechniques.filter(t => !usedTechniques.includes(t))
  const lowPerformingTechniques = techniques.filter(t => t.effectiveness_score < 0.6)

  // Recommend missing techniques
  for (const missingTechnique of missingTechniques) {
    const recommendation = generateTechniqueRecommendation(missingTechnique, transcription)
    if (recommendation) {
      recommendations.push(recommendation)
      improvementAreas.push(`${missingTechnique} Usage`)
    }
  }

  // Recommend improvements for low-performing techniques
  for (const technique of lowPerformingTechniques) {
    const improvement = generateTechniqueImprovement(technique, transcription)
    if (improvement) {
      recommendations.push(improvement)
      improvementAreas.push(`${technique.technique} Effectiveness`)
      
      // Add suggested phrase improvements
      const phraseImprovement = generatePhraseImprovement(technique, transcription)
      if (phraseImprovement) {
        suggestedPhrases.push(phraseImprovement)
      }
    }
  }
}

async function analyzeObjectionHandlingForRecommendations(
  objections: any[],
  transcription: any,
  recommendations: Recommendation[],
  improvementAreas: string[],
  suggestedPhrases: any[]
): Promise<void> {

  const unresolvedObjections = objections.filter(o => o.resolution_status === 'unresolved')
  const poorlyHandledObjections = objections.filter(o => o.effectiveness_score < 0.5)

  // Recommend better objection handling
  for (const objection of unresolvedObjections.concat(poorlyHandledObjections)) {
    const recommendation = generateObjectionHandlingRecommendation(objection, transcription)
    if (recommendation) {
      recommendations.push(recommendation)
      improvementAreas.push(`${objection.objection_type} Handling`)
      
      // Add better response phrases
      const betterResponse = generateBetterObjectionResponse(objection)
      if (betterResponse) {
        suggestedPhrases.push(betterResponse)
      }
    }
  }

  // If no objections were handled, recommend proactive objection prevention
  if (objections.length === 0) {
    recommendations.push({
      id: `objection-prevention-${Date.now()}`,
      title: 'Implement Proactive Objection Prevention',
      description: 'Address common concerns before they become objections',
      priority: 'medium',
      category: 'objection_handling',
      specific_example: 'No objections were raised, but proactive prevention can improve flow',
      suggested_improvement: 'Anticipate and address common concerns early in the conversation',
      impact_score: 0.7,
      actionable_steps: [
        'Research common objections in your industry',
        'Address price concerns before presenting pricing',
        'Mention social proof to build trust early',
        'Use phrases like "You might be wondering..." to address concerns'
      ]
    })
    improvementAreas.push('Proactive Objection Prevention')
  }
}

async function analyzeSentimentForRecommendations(
  sentiment: any,
  transcription: any,
  audioFeatures: any,
  recommendations: Recommendation[],
  improvementAreas: string[],
  suggestedPhrases: any[]
): Promise<void> {

  // Analyze sentiment progression and identify improvement opportunities
  if (sentiment.overall_sentiment === 'negative' || sentiment.sentiment_score < 0.4) {
    recommendations.push({
      id: `sentiment-improvement-${Date.now()}`,
      title: 'Improve Customer Engagement and Sentiment',
      description: 'Customer sentiment was below optimal levels throughout the call',
      priority: 'high',
      category: 'communication',
      specific_example: `Overall sentiment: ${sentiment.overall_sentiment} (${sentiment.sentiment_score.toFixed(2)})`,
      suggested_improvement: 'Focus on building rapport and addressing customer concerns more effectively',
      impact_score: 0.9,
      actionable_steps: [
        'Start with more engaging rapport-building questions',
        'Use active listening phrases to show understanding',
        'Address concerns immediately when they arise',
        'Ask permission before presenting solutions',
        'Use more positive and enthusiastic language'
      ]
    })
    improvementAreas.push('Customer Engagement')
  }

  // Analyze sentiment drops
  if (sentiment.sentiment_progression && sentiment.sentiment_progression.length > 1) {
    const sentimentDrops = findSentimentDrops(sentiment.sentiment_progression)
    
    for (const drop of sentimentDrops) {
      recommendations.push({
        id: `sentiment-drop-${drop.timestamp}`,
        title: 'Address Sentiment Drop Point',
        description: 'Customer sentiment decreased significantly at this moment',
        priority: 'medium',
        category: 'communication',
        specific_example: `Sentiment dropped from ${drop.before.toFixed(2)} to ${drop.after.toFixed(2)} at ${formatTime(drop.timestamp)}`,
        suggested_improvement: 'Identify what caused the sentiment drop and adjust approach',
        impact_score: 0.6,
        actionable_steps: [
          'Review what was said just before the sentiment drop',
          'Consider if the timing was appropriate',
          'Practice alternative approaches for similar situations',
          'Use empathy statements when discussing sensitive topics'
        ],
        related_timestamp: drop.timestamp
      })
    }
  }
}

async function analyzeFlowForRecommendations(
  flow: any,
  transcription: any,
  recommendations: Recommendation[],
  improvementAreas: string[],
  suggestedPhrases: any[]
): Promise<void> {

  // Analyze talk time ratio
  if (flow.talk_time_ratio.salesperson > 0.75) {
    recommendations.push({
      id: `talk-time-balance-${Date.now()}`,
      title: 'Balance Talk Time - Listen More',
      description: 'You spoke too much during the call, limiting customer engagement',
      priority: 'high',
      category: 'communication',
      specific_example: `You spoke ${(flow.talk_time_ratio.salesperson * 100).toFixed(0)}% of the time`,
      suggested_improvement: 'Ask more questions and allow customer to share their thoughts',
      impact_score: 0.8,
      actionable_steps: [
        'Use more open-ended questions',
        'Practice active listening techniques',
        'Allow for comfortable silences after questions',
        'Summarize what you heard before responding',
        'Aim for 60-65% talk time maximum'
      ]
    })
    improvementAreas.push('Talk Time Balance')
  }

  // Analyze question ratio
  if (flow.question_to_statement_ratio < 0.3) {
    recommendations.push({
      id: `question-ratio-${Date.now()}`,
      title: 'Ask More Discovery Questions',
      description: 'Increase the ratio of questions to statements for better discovery',
      priority: 'medium',
      category: 'discovery',
      specific_example: `Question to statement ratio: ${flow.question_to_statement_ratio.toFixed(2)}`,
      suggested_improvement: 'Use more questions to understand customer needs and build engagement',
      impact_score: 0.7,
      actionable_steps: [
        'Prepare a list of discovery questions before calls',
        'Use follow-up questions to dig deeper',
        'Ask "What" and "How" questions instead of yes/no questions',
        'Use questions to guide the conversation flow'
      ]
    })
    improvementAreas.push('Discovery Questions')
  }

  // Analyze conversation structure
  if (flow.structure_score < 0.6) {
    recommendations.push({
      id: `structure-improvement-${Date.now()}`,
      title: 'Improve Conversation Structure',
      description: 'The call lacked clear structure and logical flow',
      priority: 'medium',
      category: 'technique',
      specific_example: `Structure score: ${flow.structure_score.toFixed(2)}`,
      suggested_improvement: 'Follow a clear call structure: Opening → Discovery → Presentation → Closing',
      impact_score: 0.6,
      actionable_steps: [
        'Start with a clear agenda',
        'Use transition phrases between sections',
        'Summarize key points before moving forward',
        'End with clear next steps',
        'Practice a consistent call framework'
      ]
    })
    improvementAreas.push('Call Structure')
  }
}

async function analyzeKeyMomentsForRecommendations(
  keyMoments: any[],
  transcription: any,
  recommendations: Recommendation[],
  improvementAreas: string[],
  suggestedPhrases: any[]
): Promise<void> {

  // Analyze missed opportunities
  const buyingSignals = keyMoments.filter(m => m.moment_type === 'buying_signal')
  const objectionMoments = keyMoments.filter(m => m.moment_type === 'objection')
  const breakthroughMoments = keyMoments.filter(m => m.moment_type === 'breakthrough')

  // Recommend capitalizing on buying signals
  for (const signal of buyingSignals) {
    if (signal.impact_score > 0.7) {
      recommendations.push({
        id: `buying-signal-${signal.timestamp}`,
        title: 'Capitalize on Buying Signal',
        description: 'Strong buying signal was detected but may not have been fully leveraged',
        priority: 'high',
        category: 'closing',
        specific_example: signal.context,
        suggested_improvement: 'When customers show interest, ask for commitment or next steps immediately',
        impact_score: 0.9,
        actionable_steps: [
          'Recognize buying signals in real-time',
          'Ask assumptive closing questions',
          'Suggest specific next steps',
          'Create urgency when appropriate',
          'Confirm commitment before ending'
        ],
        related_timestamp: signal.timestamp
      })
    }
  }

  // Recommend better breakthrough follow-up
  for (const breakthrough of breakthroughMoments) {
    recommendations.push({
      id: `breakthrough-followup-${breakthrough.timestamp}`,
      title: 'Build on Breakthrough Moments',
      description: 'Customer understanding moment could be leveraged more effectively',
      priority: 'medium',
      category: 'technique',
      specific_example: breakthrough.context,
      suggested_improvement: 'When customers have "aha" moments, immediately connect to their specific needs',
      impact_score: 0.7,
      actionable_steps: [
        'Acknowledge the customer\'s understanding',
        'Connect the insight to their specific situation',
        'Ask how this applies to their business',
        'Build momentum toward a decision',
        'Reference this understanding later in the call'
      ],
      related_timestamp: breakthrough.timestamp
    })
  }
}

// Helper functions
function generateTechniqueRecommendation(technique: string, transcription: any): Recommendation | null {
  const techniqueGuides = {
    'Open-Ended Questions': {
      description: 'Use more open-ended questions to encourage customer participation',
      steps: [
        'Replace yes/no questions with "What", "How", "Why" questions',
        'Ask about current challenges and goals',
        'Encourage customers to elaborate on their responses',
        'Use follow-up questions to dig deeper'
      ],
      example: 'Instead of "Do you like your current system?", ask "What challenges are you facing with your current system?"'
    },
    'Active Listening': {
      description: 'Demonstrate that you\'re actively listening to build rapport',
      steps: [
        'Use phrases like "I understand", "That makes sense"',
        'Summarize what you heard before responding',
        'Ask clarifying questions',
        'Reference earlier points in the conversation'
      ],
      example: 'Use "Let me make sure I understand..." before presenting solutions'
    },
    'Value Proposition': {
      description: 'Clearly articulate the value and benefits of your solution',
      steps: [
        'Connect features to specific customer benefits',
        'Use quantifiable results when possible',
        'Focus on outcomes, not just features',
        'Relate value to customer\'s stated needs'
      ],
      example: 'Instead of listing features, explain how each feature solves their specific problem'
    }
  }

  const guide = techniqueGuides[technique as keyof typeof techniqueGuides]
  if (!guide) return null

  return {
    id: `missing-technique-${technique.toLowerCase().replace(/\s+/g, '-')}`,
    title: `Implement ${technique}`,
    description: guide.description,
    priority: 'medium',
    category: 'technique',
    specific_example: guide.example,
    suggested_improvement: `Incorporate ${technique.toLowerCase()} throughout your calls`,
    impact_score: 0.7,
    actionable_steps: guide.steps
  }
}

function generateTechniqueImprovement(technique: any, transcription: any): Recommendation | null {
  return {
    id: `improve-technique-${technique.technique.toLowerCase().replace(/\s+/g, '-')}`,
    title: `Improve ${technique.technique} Effectiveness`,
    description: `Your ${technique.technique.toLowerCase()} could be more effective`,
    priority: technique.effectiveness_score < 0.4 ? 'high' : 'medium',
    category: 'technique',
    specific_example: technique.context,
    suggested_improvement: `Practice better ${technique.technique.toLowerCase()} techniques`,
    impact_score: 0.8 - technique.effectiveness_score,
    actionable_steps: [
      'Review the specific context where this technique was used',
      'Practice alternative approaches',
      'Get feedback on your technique usage',
      'Study best practices for this technique'
    ],
    related_timestamp: technique.timestamp
  }
}

function generateObjectionHandlingRecommendation(objection: any, transcription: any): Recommendation | null {
  const handlingGuides = {
    'Price Objection': {
      steps: [
        'Acknowledge the concern about budget',
        'Reframe the conversation around value and ROI',
        'Break down costs into smaller, manageable terms',
        'Provide payment options or alternatives',
        'Use social proof from similar customers'
      ]
    },
    'Time Objection': {
      steps: [
        'Acknowledge their busy schedule',
        'Emphasize the cost of not taking action',
        'Offer to start with a small pilot or trial',
        'Provide a clear timeline and milestones',
        'Show how the solution saves time long-term'
      ]
    },
    'Authority Objection': {
      steps: [
        'Ask who else is involved in the decision',
        'Offer to present to the decision maker',
        'Provide materials they can share internally',
        'Understand the decision-making process',
        'Schedule a follow-up with all stakeholders'
      ]
    }
  }

  const guide = handlingGuides[objection.objection_type as keyof typeof handlingGuides]
  const steps = guide?.steps || [
    'Listen carefully to understand the real concern',
    'Acknowledge their perspective',
    'Provide specific evidence or examples',
    'Ask follow-up questions to ensure resolution',
    'Confirm they\'re satisfied with your response'
  ]

  return {
    id: `objection-handling-${objection.timestamp}`,
    title: `Better ${objection.objection_type} Handling`,
    description: `Improve how you handle ${objection.objection_type.toLowerCase()}s`,
    priority: objection.effectiveness_score < 0.3 ? 'high' : 'medium',
    category: 'objection_handling',
    specific_example: `Customer said: "${objection.objection}" - Your response: "${objection.salesperson_response}"`,
    suggested_improvement: `Use proven techniques for handling ${objection.objection_type.toLowerCase()}s`,
    impact_score: 0.9 - objection.effectiveness_score,
    actionable_steps: steps,
    related_timestamp: objection.timestamp
  }
}

function generatePhraseImprovement(technique: any, transcription: any): any {
  const phraseImprovements = {
    'Open-Ended Questions': {
      current: 'Do you have any issues?',
      suggested: 'What challenges are you currently facing?',
      reason: 'More specific and encourages detailed responses'
    },
    'Active Listening': {
      current: 'OK',
      suggested: 'I understand, and that makes perfect sense given your situation',
      reason: 'Shows deeper engagement and understanding'
    },
    'Value Proposition': {
      current: 'Our product has many features',
      suggested: 'This specific feature will help you reduce costs by 20%',
      reason: 'Connects features to specific, quantifiable benefits'
    }
  }

  const improvement = phraseImprovements[technique.technique as keyof typeof phraseImprovements]
  if (!improvement) return null

  return {
    context: technique.technique,
    current_phrase: improvement.current,
    suggested_phrase: improvement.suggested,
    reason: improvement.reason
  }
}

function generateBetterObjectionResponse(objection: any): any {
  const betterResponses = {
    'Price Objection': {
      current: 'This is actually a good price',
      suggested: 'I understand budget is important. Let me show you how this investment typically pays for itself within 6 months through increased efficiency.',
      reason: 'Acknowledges concern and reframes around ROI'
    },
    'Time Objection': {
      current: 'It won\'t take long to implement',
      suggested: 'I appreciate that time is valuable. What if we could start with a pilot program that requires just 2 hours of your time but shows immediate results?',
      reason: 'Acknowledges time constraints and offers a low-commitment alternative'
    }
  }

  const response = betterResponses[objection.objection_type as keyof typeof betterResponses]
  if (!response) return null

  return {
    context: `${objection.objection_type} Response`,
    current_phrase: objection.salesperson_response,
    suggested_phrase: response.suggested,
    reason: response.reason
  }
}

function filterRecommendations(
  recommendations: Recommendation[],
  maxRecommendations: number,
  focusAreas: string[]
): Recommendation[] {
  
  let filtered = recommendations

  // Filter by focus areas if specified
  if (focusAreas.length > 0) {
    filtered = filtered.filter(r => focusAreas.includes(r.category))
  }

  // Sort by priority and impact score
  filtered.sort((a, b) => {
    const priorityWeight = { high: 3, medium: 2, low: 1 }
    const priorityDiff = priorityWeight[b.priority] - priorityWeight[a.priority]
    
    if (priorityDiff !== 0) return priorityDiff
    return b.impact_score - a.impact_score
  })

  // Limit to max recommendations
  return filtered.slice(0, maxRecommendations)
}

function findSentimentDrops(progression: any[]): any[] {
  const drops = []
  
  for (let i = 1; i < progression.length; i++) {
    const current = progression[i]
    const previous = progression[i - 1]
    
    if (previous.score - current.score > 0.2) { // Significant drop
      drops.push({
        timestamp: current.timestamp,
        before: previous.score,
        after: current.score,
        trigger: current.trigger
      })
    }
  }
  
  return drops
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
}