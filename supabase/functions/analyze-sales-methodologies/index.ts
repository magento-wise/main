import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface MethodologyAnalysisRequest {
  callId: string;
  transcription: any;
  audioFeatures: any;
}

interface SalesMethodology {
  name: string;
  framework: string;
  adherence_score: number;
  stages_identified: string[];
  missing_stages: string[];
  effectiveness_rating: number;
  specific_techniques: MethodologyTechnique[];
  psychological_principles: PsychologyPrinciple[];
}

interface MethodologyTechnique {
  technique: string;
  timestamp: number;
  context: string;
  effectiveness: number;
  mentor_reference: string;
}

interface PsychologyPrinciple {
  principle: string;
  application: string;
  timestamp: number;
  effectiveness: number;
  psychological_impact: string;
}

// Leading Sales Methodologies Database
const SALES_METHODOLOGIES = {
  SPIN_SELLING: {
    name: "SPIN Selling",
    framework: "Neil Rackham",
    stages: ["Situation", "Problem", "Implication", "Need-Payoff"],
    patterns: {
      situation: ["current situation", "how do you currently", "what's your process", "tell me about"],
      problem: ["what problems", "challenges", "difficulties", "issues", "pain points"],
      implication: ["what happens if", "impact", "consequences", "cost of not", "what would happen"],
      need_payoff: ["how important", "what would it mean", "how useful", "value of solving"]
    }
  },
  
  CHALLENGER_SALE: {
    name: "Challenger Sale",
    framework: "Matthew Dixon & Brent Adamson",
    stages: ["Teach", "Tailor", "Take Control"],
    patterns: {
      teach: ["according to research", "industry data shows", "companies like yours", "what we've found"],
      tailor: ["specific to your", "in your industry", "for companies your size", "given your situation"],
      take_control: ["here's what I recommend", "the best approach", "you should consider", "my suggestion"]
    }
  },

  SANDLER_SYSTEM: {
    name: "Sandler System",
    framework: "David Sandler",
    stages: ["Bonding & Rapport", "Up-Front Contract", "Pain", "Budget", "Decision", "Fulfillment", "Post-Sell"],
    patterns: {
      bonding: ["how are you", "tell me about yourself", "I appreciate", "I understand"],
      upfront_contract: ["here's what I'd like to do", "is that okay with you", "does that work"],
      pain: ["what's not working", "what keeps you up", "biggest challenge", "frustration"],
      budget: ["what's your investment range", "budget allocated", "financial parameters"],
      decision: ["who else is involved", "decision process", "timeline", "next steps"]
    }
  },

  CLOSER_FRAMEWORK: {
    name: "CLOSER Framework",
    framework: "Alex Hormozi",
    stages: ["Clarify", "Label", "Overview", "Sell", "Explain", "Reinforce"],
    patterns: {
      clarify: ["let me understand", "clarify for me", "make sure I get this"],
      label: ["so you're saying", "what I'm hearing", "it sounds like"],
      overview: ["here's how this works", "let me walk you through", "the process is"],
      sell: ["this will help you", "the benefit is", "what this means for you"],
      explain: ["here's why", "the reason is", "this is important because"],
      reinforce: ["does that make sense", "how does that sound", "are you with me"]
    }
  },

  STRAIGHT_LINE: {
    name: "Straight Line Persuasion",
    framework: "Jordan Belfort",
    stages: ["Opening", "Information Gathering", "Presentation", "Objection Handling", "Closing"],
    patterns: {
      opening: ["reason for my call", "I'm calling because", "quick question"],
      information_gathering: ["tell me", "help me understand", "what's important to you"],
      presentation: ["let me show you", "here's what we do", "the way this works"],
      objection_handling: ["I hear what you're saying", "let me address that", "that's a great question"],
      closing: ["does this make sense", "are you ready to move forward", "shall we get started"]
    }
  },

  MEDDIC: {
    name: "MEDDIC",
    framework: "Jack Napoli",
    stages: ["Metrics", "Economic Buyer", "Decision Criteria", "Decision Process", "Identify Pain", "Champion"],
    patterns: {
      metrics: ["what are you measuring", "current numbers", "target metrics", "ROI"],
      economic_buyer: ["who makes the final decision", "budget authority", "who signs off"],
      decision_criteria: ["what's important in your decision", "evaluation criteria", "must-haves"],
      decision_process: ["how do you typically", "what's your process", "timeline"],
      identify_pain: ["what's driving this", "current challenges", "pain points"],
      champion: ["who else supports this", "internal advocate", "who benefits most"]
    }
  }
}

// Psychological Principles Database
const PSYCHOLOGY_PRINCIPLES = {
  CIALDINI_PRINCIPLES: {
    reciprocity: {
      patterns: ["I'll give you", "complimentary", "no charge", "free", "as a favor"],
      impact: "Creates obligation to return favor"
    },
    commitment_consistency: {
      patterns: ["you said", "you mentioned", "you agreed", "based on what you told me"],
      impact: "Leverages desire to be consistent with previous statements"
    },
    social_proof: {
      patterns: ["other customers", "companies like yours", "most people", "everyone is"],
      impact: "Uses others' behavior as guide for correct action"
    },
    authority: {
      patterns: ["expert says", "research shows", "according to", "studies prove"],
      impact: "Leverages respect for authority figures"
    },
    liking: {
      patterns: ["we have in common", "I agree with you", "similar to you", "I understand"],
      impact: "People say yes to people they like"
    },
    scarcity: {
      patterns: ["limited time", "only a few left", "exclusive", "deadline", "last chance"],
      impact: "Items become more valuable when less available"
    }
  },

  BEHAVIORAL_ECONOMICS: {
    loss_aversion: {
      patterns: ["you'll lose", "miss out", "cost of not acting", "what happens if you don't"],
      impact: "People feel losses more strongly than equivalent gains"
    },
    anchoring: {
      patterns: ["typically costs", "most companies pay", "starting at", "compared to"],
      impact: "First number influences all subsequent judgments"
    },
    framing: {
      patterns: ["investment vs cost", "opportunity vs risk", "gain vs prevent loss"],
      impact: "How information is presented affects decisions"
    },
    urgency: {
      patterns: ["act now", "today only", "immediate", "right now", "don't wait"],
      impact: "Time pressure motivates faster decisions"
    }
  },

  TACTICAL_EMPATHY: {
    labeling: {
      patterns: ["it seems like", "it sounds like", "it looks like", "it feels like"],
      impact: "Validates emotions and builds connection"
    },
    mirroring: {
      patterns: ["repeat last 1-3 words", "echo key phrases"],
      impact: "Creates subconscious connection and encourages elaboration"
    },
    calibrated_questions: {
      patterns: ["how am I supposed to", "what am I supposed to do", "how does this work"],
      impact: "Guides counterpart to solve your problems"
    },
    accusation_audit: {
      patterns: ["you probably think", "you might feel", "you may believe"],
      impact: "Addresses negative assumptions upfront"
    }
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const request: MethodologyAnalysisRequest = await req.json()

    if (!request.callId || !request.transcription) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Analyzing sales methodologies for call ${request.callId}`)

    // Analyze each methodology
    const methodologyResults: SalesMethodology[] = []

    for (const [key, methodology] of Object.entries(SALES_METHODOLOGIES)) {
      const analysis = await analyzeMethodology(
        methodology,
        request.transcription,
        request.audioFeatures
      )
      methodologyResults.push(analysis)
    }

    // Analyze psychological principles
    const psychologyAnalysis = await analyzePsychologyPrinciples(
      request.transcription,
      request.audioFeatures
    )

    // Determine dominant methodology
    const dominantMethodology = methodologyResults.reduce((prev, current) => 
      prev.adherence_score > current.adherence_score ? prev : current
    )

    // Generate methodology-specific recommendations
    const recommendations = await generateMethodologyRecommendations(
      methodologyResults,
      psychologyAnalysis,
      request.transcription
    )

    // Save results to database
    const analysisData = {
      call_id: request.callId,
      methodologies_detected: methodologyResults,
      dominant_methodology: dominantMethodology.name,
      methodology_adherence_score: dominantMethodology.adherence_score,
      psychology_principles: psychologyAnalysis,
      methodology_recommendations: recommendations,
      analysis_timestamp: new Date().toISOString()
    }

    const { error: insertError } = await supabaseClient
      .from('methodology_analyses')
      .upsert(analysisData)

    if (insertError) {
      console.error('Database insert error:', insertError)
      return new Response(
        JSON.stringify({ error: 'Failed to save analysis' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({
        success: true,
        callId: request.callId,
        analysis: {
          dominant_methodology: dominantMethodology.name,
          adherence_score: dominantMethodology.adherence_score,
          methodologies_detected: methodologyResults.length,
          psychology_principles_used: psychologyAnalysis.length,
          top_recommendations: recommendations.slice(0, 3),
          effectiveness_rating: calculateOverallEffectiveness(methodologyResults, psychologyAnalysis)
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Methodology analysis error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

async function analyzeMethodology(
  methodology: any,
  transcription: any,
  audioFeatures: any
): Promise<SalesMethodology> {
  
  const speakers = transcription.speakers || []
  const salespersonSegments = speakers.filter((s: any) => s.speaker === 'Speaker_1')
  
  const stagesIdentified: string[] = []
  const techniques: MethodologyTechnique[] = []
  let totalAdherence = 0
  let stageCount = 0

  // Analyze each stage of the methodology
  for (const [stageName, patterns] of Object.entries(methodology.patterns)) {
    let stageFound = false
    let stageEffectiveness = 0

    for (const segment of salespersonSegments) {
      const text = segment.text.toLowerCase()
      
      for (const pattern of patterns as string[]) {
        if (text.includes(pattern.toLowerCase())) {
          stageFound = true
          stageCount++
          
          // Calculate effectiveness based on customer response
          const effectiveness = calculateTechniqueEffectiveness(segment, speakers, audioFeatures)
          stageEffectiveness = Math.max(stageEffectiveness, effectiveness)
          
          techniques.push({
            technique: `${methodology.name} - ${stageName}`,
            timestamp: segment.start_time,
            context: segment.text,
            effectiveness: effectiveness,
            mentor_reference: `${methodology.framework} - ${stageName} technique`
          })
          
          break
        }
      }
    }

    if (stageFound) {
      stagesIdentified.push(stageName)
      totalAdherence += stageEffectiveness
    }
  }

  const adherenceScore = stageCount > 0 ? totalAdherence / stageCount : 0
  const missingStages = methodology.stages.filter((stage: string) => 
    !stagesIdentified.some(identified => 
      identified.toLowerCase().includes(stage.toLowerCase())
    )
  )

  return {
    name: methodology.name,
    framework: methodology.framework,
    adherence_score: adherenceScore,
    stages_identified: stagesIdentified,
    missing_stages: missingStages,
    effectiveness_rating: adherenceScore,
    specific_techniques: techniques,
    psychological_principles: [] // Will be filled by psychology analysis
  }
}

async function analyzePsychologyPrinciples(
  transcription: any,
  audioFeatures: any
): Promise<PsychologyPrinciple[]> {
  
  const principles: PsychologyPrinciple[] = []
  const speakers = transcription.speakers || []
  const salespersonSegments = speakers.filter((s: any) => s.speaker === 'Speaker_1')

  // Analyze Cialdini's 6 Principles
  for (const [principleName, principleData] of Object.entries(PSYCHOLOGY_PRINCIPLES.CIALDINI_PRINCIPLES)) {
    for (const segment of salespersonSegments) {
      const text = segment.text.toLowerCase()
      
      for (const pattern of principleData.patterns) {
        if (text.includes(pattern.toLowerCase())) {
          const effectiveness = calculateTechniqueEffectiveness(segment, speakers, audioFeatures)
          
          principles.push({
            principle: `Cialdini - ${principleName}`,
            application: pattern,
            timestamp: segment.start_time,
            effectiveness: effectiveness,
            psychological_impact: principleData.impact
          })
        }
      }
    }
  }

  // Analyze Behavioral Economics principles
  for (const [principleName, principleData] of Object.entries(PSYCHOLOGY_PRINCIPLES.BEHAVIORAL_ECONOMICS)) {
    for (const segment of salespersonSegments) {
      const text = segment.text.toLowerCase()
      
      for (const pattern of principleData.patterns) {
        if (text.includes(pattern.toLowerCase())) {
          const effectiveness = calculateTechniqueEffectiveness(segment, speakers, audioFeatures)
          
          principles.push({
            principle: `Behavioral Economics - ${principleName}`,
            application: pattern,
            timestamp: segment.start_time,
            effectiveness: effectiveness,
            psychological_impact: principleData.impact
          })
        }
      }
    }
  }

  // Analyze Tactical Empathy (Chris Voss)
  for (const [techniqueName, techniqueData] of Object.entries(PSYCHOLOGY_PRINCIPLES.TACTICAL_EMPATHY)) {
    for (const segment of salespersonSegments) {
      const text = segment.text.toLowerCase()
      
      for (const pattern of techniqueData.patterns) {
        if (text.includes(pattern.toLowerCase())) {
          const effectiveness = calculateTechniqueEffectiveness(segment, speakers, audioFeatures)
          
          principles.push({
            principle: `Tactical Empathy - ${techniqueName}`,
            application: pattern,
            timestamp: segment.start_time,
            effectiveness: effectiveness,
            psychological_impact: techniqueData.impact
          })
        }
      }
    }
  }

  return principles.sort((a, b) => b.effectiveness - a.effectiveness)
}

async function generateMethodologyRecommendations(
  methodologies: SalesMethodology[],
  psychology: PsychologyPrinciple[],
  transcription: any
): Promise<string[]> {
  
  const recommendations: string[] = []
  
  // Find the best performing methodology
  const bestMethodology = methodologies.reduce((prev, current) => 
    prev.adherence_score > current.adherence_score ? prev : current
  )

  // Recommend focusing on the best methodology
  if (bestMethodology.adherence_score > 0.6) {
    recommendations.push(
      `Continue leveraging ${bestMethodology.name} - you're showing ${(bestMethodology.adherence_score * 100).toFixed(0)}% adherence. Focus on the missing stages: ${bestMethodology.missing_stages.join(', ')}`
    )
  } else {
    recommendations.push(
      `Consider adopting a more structured approach. ${bestMethodology.name} shows the most promise for your style, but needs more consistent application.`
    )
  }

  // Recommend missing psychological principles
  const usedPrinciples = psychology.map(p => p.principle)
  const missingPrinciples = [
    'Cialdini - social_proof',
    'Cialdini - scarcity', 
    'Behavioral Economics - loss_aversion',
    'Tactical Empathy - labeling'
  ].filter(principle => !usedPrinciples.some(used => used.includes(principle.split(' - ')[1])))

  if (missingPrinciples.length > 0) {
    recommendations.push(
      `Incorporate these psychological principles: ${missingPrinciples.map(p => p.split(' - ')[1]).join(', ')} to increase persuasive impact`
    )
  }

  // Recommend based on methodology gaps
  for (const methodology of methodologies) {
    if (methodology.missing_stages.length > 0 && methodology.adherence_score > 0.3) {
      recommendations.push(
        `In ${methodology.name}, focus on: ${methodology.missing_stages[0]} - this stage was missing but could significantly improve your results`
      )
    }
  }

  return recommendations.slice(0, 5) // Return top 5 recommendations
}

function calculateTechniqueEffectiveness(
  segment: any,
  allSpeakers: any[],
  audioFeatures: any
): number {
  let effectiveness = 0.5 // Base effectiveness

  // Check customer response after technique
  const nextCustomerSegment = allSpeakers.find(s => 
    s.speaker === 'Speaker_2' && s.start_time > segment.end_time
  )

  if (nextCustomerSegment) {
    const responseText = nextCustomerSegment.text.toLowerCase()
    const positiveResponses = ['yes', 'good', 'interesting', 'tell me more', 'that makes sense', 'i see', 'exactly']
    const negativeResponses = ['no', 'not interested', 'i don\'t think so', 'that won\'t work']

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

function calculateOverallEffectiveness(
  methodologies: SalesMethodology[],
  psychology: PsychologyPrinciple[]
): number {
  const avgMethodologyScore = methodologies.reduce((sum, m) => sum + m.adherence_score, 0) / methodologies.length
  const avgPsychologyScore = psychology.length > 0 
    ? psychology.reduce((sum, p) => sum + p.effectiveness, 0) / psychology.length 
    : 0.5

  return (avgMethodologyScore * 0.6) + (avgPsychologyScore * 0.4)
}