import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface RecommendationRequest {
  callId: string;
  analysisId?: string;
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

interface CallAnalysisData {
  call_id: string;
  overall_score: number;
  sales_techniques: any[];
  objection_handling: any[];
  customer_sentiment: any;
  conversation_flow: any;
  key_moments: any[];
}

interface TranscriptionData {
  transcription_text: string;
  speakers: any[];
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

    // Get call analysis data
    const { data: analysisData, error: analysisError } = await supabaseClient
      .from('call_analyses')
      .select('*')
      .eq('call_id', request.callId)
      .single()

    if (analysisError || !analysisData) {
      return new Response(
        JSON.stringify({ error: 'Call analysis not found. Please run AI analysis first.' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Get transcription data for examples
    const { data: transcriptionData, error: transcriptionError } = await supabaseClient
      .from('call_transcriptions')
      .select('transcription_text, speakers')
      .eq('call_id', request.callId)
      .single()

    if (transcriptionError || !transcriptionData) {
      return new Response(
        JSON.stringify({ error: 'Call transcription not found.' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log(`Generating recommendations for call ${request.callId}`)

    // Generate recommendations based on analysis
    const recommendations = await generateRecommendations(
      analysisData,
      transcriptionData,
      request.focusAreas || []
    )

    // Save recommendations to database
    const recommendationsData = {
      call_id: request.callId,
      analysis_id: analysisData.id,
      recommendations: recommendations,
      priority_order: recommendations.map((r, index) => index + 1),
      improvement_areas: extractImprovementAreas(recommendations),
      suggested_phrases: extractSuggestedPhrases(recommendations)
    }

    const { error: insertError } = await supabaseClient
      .from('call_recommendations')
      .upsert(recommendationsData)

    if (insertError) {
      console.error('Database insert error:', insertError)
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

    // Update call status
    await supabaseClient
      .from('sales_calls')
      .update({ status: 'completed' })
      .eq('id', request.callId)

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        callId: request.callId,
        recommendations: recommendations,
        summary: {
          total_recommendations: recommendations.length,
          high_priority: recommendations.filter(r => r.priority === 'high').length,
          medium_priority: recommendations.filter(r => r.priority === 'medium').length,
          low_priority: recommendations.filter(r => r.priority === 'low').length,
          categories: [...new Set(recommendations.map(r => r.category))],
          avg_impact_score: recommendations.reduce((sum, r) => sum + r.impact_score, 0) / recommendations.length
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
  analysisData: CallAnalysisData,
  transcriptionData: TranscriptionData,
  focusAreas: string[]
): Promise<Recommendation[]> {
  
  const recommendations: Recommendation[] = []
  const speakers = transcriptionData.speakers || []
  const salespersonSegments = speakers.filter((s: any) => s.speaker === 'Speaker_1')
  const customerSegments = speakers.filter((s: any) => s.speaker === 'Speaker_2')

  // 1. Analyze overall score and generate score-based recommendations
  if (analysisData.overall_score < 6) {
    recommendations.push(...generateLowScoreRecommendations(analysisData, salespersonSegments))
  } else if (analysisData.overall_score >= 8) {
    recommendations.push(...generateHighScoreRecommendations(analysisData, salespersonSegments))
  }

  // 2. Analyze sales techniques and suggest improvements
  recommendations.push(...generateTechniqueRecommendations(analysisData.sales_techniques, salespersonSegments))

  // 3. Analyze objection handling
  if (analysisData.objection_handling && analysisData.objection_handling.length > 0) {
    recommendations.push(...generateObjectionHandlingRecommendations(analysisData.objection_handling, speakers))
  }

  // 4. Analyze customer sentiment
  recommendations.push(...generateSentimentRecommendations(analysisData.customer_sentiment, customerSegments))

  // 5. Analyze conversation flow
  recommendations.push(...generateConversationFlowRecommendations(analysisData.conversation_flow, speakers))

  // 6. Analyze key moments
  if (analysisData.key_moments && analysisData.key_moments.length > 0) {
    recommendations.push(...generateKeyMomentsRecommendations(analysisData.key_moments, speakers))
  }

  // Sort by impact score and priority, then take top 5
  const sortedRecommendations = recommendations
    .sort((a, b) => {
      const priorityWeight = { high: 3, medium: 2, low: 1 }
      const priorityDiff = priorityWeight[b.priority] - priorityWeight[a.priority]
      if (priorityDiff !== 0) return priorityDiff
      return b.impact_score - a.impact_score
    })
    .slice(0, 5)

  // Add unique IDs
  return sortedRecommendations.map((rec, index) => ({
    ...rec,
    id: `rec_${Date.now()}_${index}`
  }))
}

function generateLowScoreRecommendations(
  analysisData: CallAnalysisData,
  salespersonSegments: any[]
): Recommendation[] {
  const recommendations: Recommendation[] = []

  // Find a specific example of poor performance
  const exampleSegment = salespersonSegments.find(s => s.text.length > 50) || salespersonSegments[0]
  
  recommendations.push({
    id: '',
    title: 'Improve Overall Call Structure',
    description: 'Your call score indicates room for improvement in overall structure and approach.',
    priority: 'high',
    category: 'technique',
    specific_example: exampleSegment ? `"${exampleSegment.text.substring(0, 100)}..."` : 'No specific example available',
    suggested_improvement: 'Focus on following a structured sales methodology like SPIN or Challenger Sale. Start with discovery questions, understand the customer\'s needs, then present solutions.',
    impact_score: 0.9,
    actionable_steps: [
      'Prepare 5-7 discovery questions before each call',
      'Practice active listening techniques',
      'Structure your calls: Opening → Discovery → Presentation → Objection Handling → Closing',
      'Take notes during the call to reference customer pain points',
      'End each call with clear next steps'
    ],
    related_timestamp: exampleSegment?.start_time
  })

  return recommendations
}

function generateHighScoreRecommendations(
  analysisData: CallAnalysisData,
  salespersonSegments: any[]
): Recommendation[] {
  const recommendations: Recommendation[] = []

  const exampleSegment = salespersonSegments.find(s => s.text.length > 50) || salespersonSegments[0]

  recommendations.push({
    id: '',
    title: 'Excellent Performance - Share Your Success',
    description: 'Your high score shows excellent sales skills. Consider mentoring others and documenting your approach.',
    priority: 'low',
    category: 'technique',
    specific_example: exampleSegment ? `"${exampleSegment.text.substring(0, 100)}..."` : 'Excellent overall performance',
    suggested_improvement: 'Continue your excellent work and consider sharing your techniques with the team.',
    impact_score: 0.3,
    actionable_steps: [
      'Document your successful techniques for team training',
      'Mentor junior sales team members',
      'Experiment with advanced closing techniques',
      'Focus on increasing deal size rather than just closing rate'
    ],
    related_timestamp: exampleSegment?.start_time
  })

  return recommendations
}

function generateTechniqueRecommendations(
  salesTechniques: any[],
  salespersonSegments: any[]
): Recommendation[] {
  const recommendations: Recommendation[] = []

  if (!salesTechniques || salesTechniques.length === 0) {
    // No techniques identified - suggest basic techniques
    const exampleSegment = salespersonSegments[0]
    
    recommendations.push({
      id: '',
      title: 'Implement Proven Sales Techniques',
      description: 'No specific sales techniques were identified in your call. Implementing structured techniques can significantly improve your results.',
      priority: 'high',
      category: 'technique',
      specific_example: exampleSegment ? `"${exampleSegment.text.substring(0, 100)}..."` : 'General conversation without clear technique',
      suggested_improvement: 'Start using open-ended questions to understand customer needs better. Try: "What challenges are you currently facing with your current solution?"',
      impact_score: 0.8,
      actionable_steps: [
        'Learn and practice SPIN selling questions (Situation, Problem, Implication, Need-payoff)',
        'Use the "Feel, Felt, Found" technique for objections',
        'Practice assumptive closing techniques',
        'Implement social proof by mentioning similar customers'
      ],
      related_timestamp: exampleSegment?.start_time
    })
  } else {
    // Analyze existing techniques for improvement
    const lowEffectivenessTechniques = salesTechniques.filter(t => t.effectiveness_score < 0.6)
    
    if (lowEffectivenessTechniques.length > 0) {
      const technique = lowEffectivenessTechniques[0]
      
      recommendations.push({
        id: '',
        title: `Improve ${technique.technique} Execution`,
        description: `Your ${technique.technique} technique was identified but could be more effective.`,
        priority: 'medium',
        category: 'technique',
        specific_example: `"${technique.context}"`,
        suggested_improvement: getTechniqueImprovement(technique.technique),
        impact_score: 0.7,
        actionable_steps: getTechniqueActionSteps(technique.technique),
        related_timestamp: technique.timestamp
      })
    }
  }

  return recommendations
}

function generateObjectionHandlingRecommendations(
  objectionHandling: any[],
  speakers: any[]
): Recommendation[] {
  const recommendations: Recommendation[] = []

  const unresolvedObjections = objectionHandling.filter(o => o.resolution_status === 'unresolved')
  const poorlyHandledObjections = objectionHandling.filter(o => o.effectiveness_score < 0.5)

  if (unresolvedObjections.length > 0) {
    const objection = unresolvedObjections[0]
    
    recommendations.push({
      id: '',
      title: 'Improve Objection Resolution',
      description: 'You had unresolved objections that could have been handled more effectively.',
      priority: 'high',
      category: 'objection_handling',
      specific_example: `Customer: "${objection.objection}" | Your response: "${objection.salesperson_response}"`,
      suggested_improvement: getObjectionHandlingImprovement(objection.objection_type),
      impact_score: 0.8,
      actionable_steps: getObjectionHandlingSteps(objection.objection_type),
      related_timestamp: objection.timestamp
    })
  } else if (poorlyHandledObjections.length > 0) {
    const objection = poorlyHandledObjections[0]
    
    recommendations.push({
      id: '',
      title: 'Enhance Objection Handling Technique',
      description: 'Your objection handling could be more empathetic and solution-focused.',
      priority: 'medium',
      category: 'objection_handling',
      specific_example: `Customer: "${objection.objection}" | Your response: "${objection.salesperson_response}"`,
      suggested_improvement: 'Use the "Acknowledge, Understand, Respond" framework for better objection handling.',
      impact_score: 0.6,
      actionable_steps: [
        'Acknowledge the customer\'s concern first',
        'Ask clarifying questions to understand the root cause',
        'Provide specific examples or case studies',
        'Confirm the objection is resolved before moving forward'
      ],
      related_timestamp: objection.timestamp
    })
  }

  return recommendations
}

function generateSentimentRecommendations(
  customerSentiment: any,
  customerSegments: any[]
): Recommendation[] {
  const recommendations: Recommendation[] = []

  if (!customerSentiment) return recommendations

  if (customerSentiment.overall_sentiment === 'negative') {
    const negativeSegment = customerSegments.find(s => s.text.toLowerCase().includes('no') || s.text.toLowerCase().includes('not'))
    
    recommendations.push({
      id: '',
      title: 'Address Customer Concerns More Effectively',
      description: 'The customer showed negative sentiment throughout the call. Focus on understanding their concerns better.',
      priority: 'high',
      category: 'communication',
      specific_example: negativeSegment ? `"${negativeSegment.text}"` : 'Customer expressed negative sentiment',
      suggested_improvement: 'Use more empathetic language and focus on understanding before presenting solutions.',
      impact_score: 0.8,
      actionable_steps: [
        'Start with empathy: "I understand your concern..."',
        'Ask more discovery questions to understand root issues',
        'Provide specific examples of how you\'ve helped similar customers',
        'Focus on value rather than features'
      ],
      related_timestamp: negativeSegment?.start_time
    })
  } else if (customerSentiment.sentiment_score < 0.4) {
    recommendations.push({
      id: '',
      title: 'Improve Customer Engagement',
      description: 'Customer engagement was low. Work on building rapport and asking more engaging questions.',
      priority: 'medium',
      category: 'communication',
      specific_example: 'Customer responses were brief and showed limited engagement',
      suggested_improvement: 'Ask more open-ended questions and show genuine interest in their business challenges.',
      impact_score: 0.6,
      actionable_steps: [
        'Research the customer\'s company before the call',
        'Ask about their current challenges and goals',
        'Share relevant industry insights',
        'Use their name more frequently during the conversation'
      ]
    })
  }

  return recommendations
}

function generateConversationFlowRecommendations(
  conversationFlow: any,
  speakers: any[]
): Recommendation[] {
  const recommendations: Recommendation[] = []

  if (!conversationFlow) return recommendations

  if (conversationFlow.structure_score < 0.6) {
    recommendations.push({
      id: '',
      title: 'Improve Call Structure',
      description: 'Your call lacked clear structure. Following a proven framework will improve your results.',
      priority: 'medium',
      category: 'technique',
      specific_example: 'Call jumped between topics without clear progression',
      suggested_improvement: 'Follow a structured approach: Opening → Discovery → Presentation → Handling Objections → Closing.',
      impact_score: 0.7,
      actionable_steps: [
        'Create a call outline before each conversation',
        'Use transition phrases between sections',
        'Summarize key points before moving to the next topic',
        'Always end with clear next steps'
      ]
    })
  }

  if (conversationFlow.talk_time_ratio && conversationFlow.talk_time_ratio.salesperson > 0.7) {
    recommendations.push({
      id: '',
      title: 'Listen More, Talk Less',
      description: 'You spoke for most of the call. Great salespeople listen more than they talk.',
      priority: 'medium',
      category: 'communication',
      specific_example: `You spoke ${Math.round(conversationFlow.talk_time_ratio.salesperson * 100)}% of the time`,
      suggested_improvement: 'Aim for a 60/40 or 50/50 talk ratio. Ask more questions and let the customer share their needs.',
      impact_score: 0.6,
      actionable_steps: [
        'Prepare more open-ended questions',
        'Practice active listening techniques',
        'Use silence effectively to encourage customer responses',
        'Summarize what you heard before responding'
      ]
    })
  }

  return recommendations
}

function generateKeyMomentsRecommendations(
  keyMoments: any[],
  speakers: any[]
): Recommendation[] {
  const recommendations: Recommendation[] = []

  const buyingSignals = keyMoments.filter(m => m.moment_type === 'buying_signal')
  const missedOpportunities = keyMoments.filter(m => m.moment_type === 'decision_point' && m.impact_score > 0.7)

  if (buyingSignals.length > 0 && buyingSignals.some(b => b.impact_score > 0.6)) {
    const signal = buyingSignals[0]
    
    recommendations.push({
      id: '',
      title: 'Capitalize on Buying Signals',
      description: 'You identified buying signals but could have acted on them more decisively.',
      priority: 'high',
      category: 'closing',
      specific_example: `"${signal.context}"`,
      suggested_improvement: 'When you hear buying signals, ask for commitment immediately or suggest next steps.',
      impact_score: 0.8,
      actionable_steps: [
        'Recognize buying signals: "How soon would you need this?", "What would the budget be?"',
        'Respond with assumptive closes: "When would you like to get started?"',
        'Suggest specific next steps immediately',
        'Create urgency with limited-time offers or implementation timelines'
      ],
      related_timestamp: signal.timestamp
    })
  }

  if (missedOpportunities.length > 0) {
    const opportunity = missedOpportunities[0]
    
    recommendations.push({
      id: '',
      title: 'Seize Decision Moments',
      description: 'There were key moments where the customer was ready to make a decision, but the opportunity wasn\'t fully leveraged.',
      priority: 'medium',
      category: 'closing',
      specific_example: `"${opportunity.context}"`,
      suggested_improvement: opportunity.recommended_action,
      impact_score: 0.7,
      actionable_steps: [
        'Watch for decision language from customers',
        'Ask direct closing questions when you sense readiness',
        'Address any final concerns immediately',
        'Provide clear next steps and timelines'
      ],
      related_timestamp: opportunity.timestamp
    })
  }

  return recommendations
}

// Helper functions for technique-specific improvements
function getTechniqueImprovement(technique: string): string {
  const improvements: { [key: string]: string } = {
    'Open-Ended Questions': 'Make your questions more specific and focused on business impact. Instead of "What challenges do you have?", try "What specific challenges is your current solution creating for your team\'s productivity?"',
    'Active Listening': 'Show you\'re listening by summarizing what you heard and asking follow-up questions. Use phrases like "What I\'m hearing is..." and "Help me understand..."',
    'Value Proposition': 'Connect your value proposition directly to the customer\'s stated needs. Use specific numbers and outcomes when possible.',
    'Social Proof': 'Make your social proof more specific and relevant. Mention similar companies by name and specific results they achieved.',
    'Assumptive Close': 'Be more confident in your assumptive language. Instead of "If you decide to move forward...", try "When we implement this solution..."',
    'Trial Close': 'Use trial closes more frequently throughout the call to gauge interest and address concerns early.'
  }
  
  return improvements[technique] || 'Focus on executing this technique more confidently and at the right moments in the conversation.'
}

function getTechniqueActionSteps(technique: string): string[] {
  const steps: { [key: string]: string[] } = {
    'Open-Ended Questions': [
      'Prepare 5-7 specific discovery questions before each call',
      'Focus on business impact, not just features',
      'Ask follow-up questions to dig deeper',
      'Use the "5 Whys" technique to understand root causes'
    ],
    'Active Listening': [
      'Summarize what you heard before responding',
      'Ask clarifying questions',
      'Take notes during the call',
      'Use the customer\'s own words when presenting solutions'
    ],
    'Value Proposition': [
      'Quantify benefits with specific numbers',
      'Connect features to business outcomes',
      'Use customer success stories',
      'Focus on ROI and cost savings'
    ]
  }
  
  return steps[technique] || [
    'Practice this technique in role-playing scenarios',
    'Study best practices for this technique',
    'Get feedback from experienced colleagues',
    'Track your improvement over multiple calls'
  ]
}

function getObjectionHandlingImprovement(objectionType: string): string {
  const improvements: { [key: string]: string } = {
    'Price Objection': 'Focus on value rather than price. Break down the cost per user or per month, and emphasize ROI. Use the "Cost of Inaction" technique.',
    'Time Objection': 'Acknowledge their busy schedule and offer flexible implementation options. Create urgency by highlighting the cost of waiting.',
    'Authority Objection': 'Ask who else would be involved in the decision and suggest including them in the next conversation.',
    'Need Objection': 'Go deeper into their current situation. Often "we don\'t need it" means "I don\'t understand the value yet."',
    'Trust Objection': 'Provide more social proof, references, and guarantees. Address their specific concerns directly.',
    'Feature Objection': 'Focus on the core benefits they need most. Not every feature needs to be perfect for them to buy.'
  }
  
  return improvements[objectionType] || 'Use the "Feel, Felt, Found" technique: "I understand how you feel, others have felt the same way, but here\'s what they found..."'
}

function getObjectionHandlingSteps(objectionType: string): string[] {
  const steps: { [key: string]: string[] } = {
    'Price Objection': [
      'Never immediately offer a discount',
      'Ask about their budget and decision criteria',
      'Present ROI calculations and cost-benefit analysis',
      'Offer payment terms or phased implementation'
    ],
    'Time Objection': [
      'Acknowledge their time constraints',
      'Offer a pilot program or phased approach',
      'Highlight the cost of waiting',
      'Provide implementation timeline and support'
    ],
    'Authority Objection': [
      'Ask who else is involved in decisions',
      'Request to present to the decision-making team',
      'Provide materials they can share internally',
      'Offer to answer questions from other stakeholders'
    ]
  }
  
  return steps[objectionType] || [
    'Listen fully before responding',
    'Acknowledge their concern',
    'Ask clarifying questions',
    'Provide specific examples or proof points'
  ]
}

function extractImprovementAreas(recommendations: Recommendation[]): string[] {
  const areas = new Set<string>()
  
  recommendations.forEach(rec => {
    if (rec.category === 'technique') areas.add('Sales Techniques')
    if (rec.category === 'objection_handling') areas.add('Objection Handling')
    if (rec.category === 'communication') areas.add('Communication Skills')
    if (rec.category === 'closing') areas.add('Closing Techniques')
    if (rec.category === 'discovery') areas.add('Discovery Questions')
  })
  
  return Array.from(areas)
}

function extractSuggestedPhrases(recommendations: Recommendation[]): string[] {
  const phrases: string[] = []
  
  recommendations.forEach(rec => {
    if (rec.suggested_improvement.includes('"')) {
      const matches = rec.suggested_improvement.match(/"([^"]*)"/g)
      if (matches) {
        phrases.push(...matches.map(m => m.replace(/"/g, '')))
      }
    }
  })
  
  return phrases.slice(0, 10) // Limit to 10 phrases
}