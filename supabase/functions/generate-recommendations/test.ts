import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts"

// Mock test data
const mockAnalysis = {
  overall_score: 6,
  sales_techniques: [
    {
      technique: "Open-Ended Questions",
      effectiveness_score: 0.8,
      timestamp: 30,
      context: "What challenges are you facing?"
    },
    {
      technique: "Active Listening",
      effectiveness_score: 0.4,
      timestamp: 60,
      context: "OK, I see"
    }
  ],
  objection_handling: [
    {
      objection_type: "Price Objection",
      effectiveness_score: 0.3,
      resolution_status: "unresolved",
      timestamp: 120,
      objection: "That sounds expensive",
      salesperson_response: "It's actually a good price"
    }
  ],
  customer_sentiment: {
    overall_sentiment: "neutral",
    sentiment_score: 0.5,
    sentiment_progression: [
      { timestamp: 0, sentiment: "neutral", score: 0.5, trigger: "initial" },
      { timestamp: 60, sentiment: "negative", score: 0.3, trigger: "price concern" },
      { timestamp: 120, sentiment: "neutral", score: 0.5, trigger: "explanation" }
    ]
  },
  conversation_flow: {
    structure_score: 0.6,
    talk_time_ratio: { salesperson: 0.8, customer: 0.2 },
    question_to_statement_ratio: 0.2
  },
  key_moments: [
    {
      moment_type: "buying_signal",
      timestamp: 90,
      impact_score: 0.8,
      context: "This sounds interesting"
    }
  ]
}

const mockTranscription = {
  transcription_text: "Hello, what challenges are you facing? That sounds expensive. It's actually a good price.",
  speakers: [
    { speaker: "Speaker_1", text: "Hello, what challenges are you facing?", start_time: 0, end_time: 5 },
    { speaker: "Speaker_2", text: "We need a better solution", start_time: 5, end_time: 10 },
    { speaker: "Speaker_2", text: "That sounds expensive", start_time: 60, end_time: 65 },
    { speaker: "Speaker_1", text: "It's actually a good price", start_time: 65, end_time: 70 }
  ]
}

Deno.test("Recommendation request validation", () => {
  const validRequest = {
    callId: "123e4567-e89b-12d3-a456-426614174000",
    maxRecommendations: 5,
    focusAreas: ["technique", "objection_handling"]
  }

  const invalidRequest = {
    maxRecommendations: 5
  }

  assertEquals(!!validRequest.callId, true)
  assertEquals(!!invalidRequest.callId, false)
  assertEquals(validRequest.maxRecommendations, 5)
  assertEquals(Array.isArray(validRequest.focusAreas), true)
})

Deno.test("Sales techniques recommendation generation", () => {
  function generateTechniqueRecommendationBasic(technique: string): any {
    const techniqueGuides = {
      'Open-Ended Questions': {
        description: 'Use more open-ended questions to encourage customer participation',
        priority: 'medium',
        impact_score: 0.7
      },
      'Active Listening': {
        description: 'Demonstrate that you\'re actively listening to build rapport',
        priority: 'medium',
        impact_score: 0.7
      }
    }

    const guide = techniqueGuides[technique as keyof typeof techniqueGuides]
    if (!guide) return null

    return {
      id: `missing-technique-${technique.toLowerCase().replace(/\s+/g, '-')}`,
      title: `Implement ${technique}`,
      description: guide.description,
      priority: guide.priority,
      category: 'technique',
      impact_score: guide.impact_score,
      actionable_steps: ['Step 1', 'Step 2', 'Step 3']
    }
  }

  const recommendation = generateTechniqueRecommendationBasic('Open-Ended Questions')
  
  assertEquals(!!recommendation, true)
  assertEquals(recommendation.title, 'Implement Open-Ended Questions')
  assertEquals(recommendation.category, 'technique')
  assertEquals(recommendation.priority, 'medium')
  assertEquals(Array.isArray(recommendation.actionable_steps), true)
})

Deno.test("Objection handling recommendation generation", () => {
  function generateObjectionHandlingRecommendationBasic(objection: any): any {
    return {
      id: `objection-handling-${objection.timestamp}`,
      title: `Better ${objection.objection_type} Handling`,
      description: `Improve how you handle ${objection.objection_type.toLowerCase()}s`,
      priority: objection.effectiveness_score < 0.3 ? 'high' : 'medium',
      category: 'objection_handling',
      specific_example: objection.objection,
      impact_score: 0.9 - objection.effectiveness_score,
      actionable_steps: [
        'Listen carefully to understand the real concern',
        'Acknowledge their perspective',
        'Provide specific evidence or examples'
      ],
      related_timestamp: objection.timestamp
    }
  }

  const objection = mockAnalysis.objection_handling[0]
  const recommendation = generateObjectionHandlingRecommendationBasic(objection)
  
  assertEquals(!!recommendation, true)
  assertEquals(recommendation.title, 'Better Price Objection Handling')
  assertEquals(recommendation.category, 'objection_handling')
  assertEquals(recommendation.priority, 'high') // Because effectiveness_score is 0.3
  assertEquals(recommendation.impact_score, 0.6) // 0.9 - 0.3
  assertEquals(recommendation.related_timestamp, 120)
})

Deno.test("Sentiment analysis for recommendations", () => {
  function analyzeSentimentForRecommendationsBasic(sentiment: any): any[] {
    const recommendations = []

    if (sentiment.overall_sentiment === 'negative' || sentiment.sentiment_score < 0.4) {
      recommendations.push({
        id: 'sentiment-improvement',
        title: 'Improve Customer Engagement and Sentiment',
        priority: 'high',
        category: 'communication',
        impact_score: 0.9
      })
    }

    return recommendations
  }

  // Test with negative sentiment
  const negativeSentiment = { overall_sentiment: 'negative', sentiment_score: 0.3 }
  const negativeRecommendations = analyzeSentimentForRecommendationsBasic(negativeSentiment)
  assertEquals(negativeRecommendations.length, 1)
  assertEquals(negativeRecommendations[0].priority, 'high')

  // Test with positive sentiment
  const positiveSentiment = { overall_sentiment: 'positive', sentiment_score: 0.8 }
  const positiveRecommendations = analyzeSentimentForRecommendationsBasic(positiveSentiment)
  assertEquals(positiveRecommendations.length, 0)
})

Deno.test("Conversation flow recommendations", () => {
  function analyzeFlowForRecommendationsBasic(flow: any): any[] {
    const recommendations = []

    // Check talk time ratio
    if (flow.talk_time_ratio.salesperson > 0.75) {
      recommendations.push({
        id: 'talk-time-balance',
        title: 'Balance Talk Time - Listen More',
        priority: 'high',
        category: 'communication',
        impact_score: 0.8
      })
    }

    // Check question ratio
    if (flow.question_to_statement_ratio < 0.3) {
      recommendations.push({
        id: 'question-ratio',
        title: 'Ask More Discovery Questions',
        priority: 'medium',
        category: 'discovery',
        impact_score: 0.7
      })
    }

    return recommendations
  }

  const recommendations = analyzeFlowForRecommendationsBasic(mockAnalysis.conversation_flow)
  
  // Should generate both recommendations based on mock data
  assertEquals(recommendations.length, 2)
  
  const talkTimeRec = recommendations.find(r => r.id === 'talk-time-balance')
  assertEquals(!!talkTimeRec, true)
  assertEquals(talkTimeRec.priority, 'high')
  
  const questionRec = recommendations.find(r => r.id === 'question-ratio')
  assertEquals(!!questionRec, true)
  assertEquals(questionRec.priority, 'medium')
})

Deno.test("Key moments analysis", () => {
  function analyzeKeyMomentsForRecommendationsBasic(keyMoments: any[]): any[] {
    const recommendations = []

    const buyingSignals = keyMoments.filter(m => m.moment_type === 'buying_signal')
    
    for (const signal of buyingSignals) {
      if (signal.impact_score > 0.7) {
        recommendations.push({
          id: `buying-signal-${signal.timestamp}`,
          title: 'Capitalize on Buying Signal',
          priority: 'high',
          category: 'closing',
          impact_score: 0.9,
          related_timestamp: signal.timestamp
        })
      }
    }

    return recommendations
  }

  const recommendations = analyzeKeyMomentsForRecommendationsBasic(mockAnalysis.key_moments)
  
  assertEquals(recommendations.length, 1)
  assertEquals(recommendations[0].title, 'Capitalize on Buying Signal')
  assertEquals(recommendations[0].priority, 'high')
  assertEquals(recommendations[0].related_timestamp, 90)
})

Deno.test("Recommendation filtering and prioritization", () => {
  function filterRecommendationsBasic(
    recommendations: any[],
    maxRecommendations: number,
    focusAreas: string[]
  ): any[] {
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

    return filtered.slice(0, maxRecommendations)
  }

  const mockRecommendations = [
    { id: '1', category: 'technique', priority: 'medium', impact_score: 0.7 },
    { id: '2', category: 'objection_handling', priority: 'high', impact_score: 0.8 },
    { id: '3', category: 'communication', priority: 'high', impact_score: 0.9 },
    { id: '4', category: 'technique', priority: 'low', impact_score: 0.5 }
  ]

  // Test filtering by focus areas
  const filteredByCategory = filterRecommendationsBasic(mockRecommendations, 10, ['technique'])
  assertEquals(filteredByCategory.length, 2)
  assertEquals(filteredByCategory.every(r => r.category === 'technique'), true)

  // Test prioritization (high priority first, then by impact score)
  const prioritized = filterRecommendationsBasic(mockRecommendations, 10, [])
  assertEquals(prioritized[0].id, '3') // High priority, highest impact
  assertEquals(prioritized[1].id, '2') // High priority, lower impact
  assertEquals(prioritized[2].id, '1') // Medium priority

  // Test max recommendations limit
  const limited = filterRecommendationsBasic(mockRecommendations, 2, [])
  assertEquals(limited.length, 2)
})

Deno.test("Phrase improvement generation", () => {
  function generatePhraseImprovementBasic(technique: any): any {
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

  const technique = { technique: 'Active Listening' }
  const improvement = generatePhraseImprovementBasic(technique)
  
  assertEquals(!!improvement, true)
  assertEquals(improvement.context, 'Active Listening')
  assertEquals(improvement.current_phrase, 'OK')
  assertEquals(improvement.suggested_phrase.includes('understand'), true)
  assertEquals(typeof improvement.reason, 'string')
})

Deno.test("Sentiment drop detection", () => {
  function findSentimentDropsBasic(progression: any[]): any[] {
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

  const progression = mockAnalysis.customer_sentiment.sentiment_progression
  const drops = findSentimentDropsBasic(progression)
  
  assertEquals(drops.length, 1) // One significant drop from 0.5 to 0.3
  assertEquals(drops[0].timestamp, 60)
  assertEquals(drops[0].before, 0.5)
  assertEquals(drops[0].after, 0.3)
  assertEquals(drops[0].trigger, 'price concern')
})

Deno.test("Time formatting utility", () => {
  function formatTimeBasic(seconds: number): string {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  assertEquals(formatTimeBasic(0), '0:00')
  assertEquals(formatTimeBasic(30), '0:30')
  assertEquals(formatTimeBasic(60), '1:00')
  assertEquals(formatTimeBasic(90), '1:30')
  assertEquals(formatTimeBasic(125), '2:05')
})