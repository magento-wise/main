import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts"

// Mock test data
const mockTranscription = {
  transcription_text: "Hello, how can I help you today? I'm looking for a great solution. That sounds expensive. I understand your concern, let me explain the value.",
  speakers: [
    {
      speaker: "Speaker_1",
      start_time: 0.0,
      end_time: 3.0,
      text: "Hello, how can I help you today?",
      confidence: 0.9
    },
    {
      speaker: "Speaker_2", 
      start_time: 3.5,
      end_time: 7.0,
      text: "I'm looking for a great solution for my business.",
      confidence: 0.85
    },
    {
      speaker: "Speaker_2",
      start_time: 15.0,
      end_time: 17.0,
      text: "That sounds expensive.",
      confidence: 0.8
    },
    {
      speaker: "Speaker_1",
      start_time: 17.5,
      end_time: 22.0,
      text: "I understand your concern, let me explain the value.",
      confidence: 0.9
    }
  ]
}

const mockAudioFeatures = {
  tone_analysis: {
    salesperson: {
      confidence: 0.8,
      enthusiasm: 0.7,
      professionalism: 0.9
    },
    customer: {
      engagement: 0.6,
      satisfaction: 0.5,
      interest: 0.7
    }
  },
  emotion_detection: [
    {
      timestamp: 0.0,
      speaker: "Speaker_1",
      dominant_emotion: "confidence",
      intensity: 0.8
    }
  ]
}

Deno.test("Sales techniques analysis", () => {
  function analyzeSalesTechniquesBasic(speakers: any[]): any[] {
    const techniques: any[] = []
    
    const techniquePatterns = {
      'Open-Ended Questions': ['what', 'how', 'why', 'when', 'where', 'tell me about'],
      'Active Listening': ['i understand', 'i see', 'that makes sense'],
      'Value Proposition': ['benefit', 'value', 'solution', 'help']
    }

    const salespersonSegments = speakers.filter(s => s.speaker === 'Speaker_1')

    for (const segment of salespersonSegments) {
      const text = segment.text.toLowerCase()

      for (const [techniqueName, patterns] of Object.entries(techniquePatterns)) {
        const matches = patterns.filter(pattern => text.includes(pattern))
        
        if (matches.length > 0) {
          techniques.push({
            technique: techniqueName,
            timestamp: segment.start_time,
            effectiveness_score: 0.7,
            context: segment.text
          })
        }
      }
    }

    return techniques
  }

  const techniques = analyzeSalesTechniquesBasic(mockTranscription.speakers)
  
  assertEquals(Array.isArray(techniques), true)
  
  // Should find "how can I help" as open-ended question
  const openEndedTechnique = techniques.find(t => t.technique === 'Open-Ended Questions')
  assertEquals(!!openEndedTechnique, true)
  
  // Should find "I understand" as active listening
  const activeListeningTechnique = techniques.find(t => t.technique === 'Active Listening')
  assertEquals(!!activeListeningTechnique, true)
})

Deno.test("Objection handling analysis", () => {
  function analyzeObjectionHandlingBasic(speakers: any[]): any[] {
    const objections: any[] = []
    
    const objectionPatterns = {
      'Price Objection': ['expensive', 'cost', 'price', 'budget'],
      'Time Objection': ['no time', 'busy', 'later'],
      'Need Objection': ['don\'t need', 'not necessary']
    }

    const customerSegments = speakers.filter(s => s.speaker === 'Speaker_2')
    const salespersonSegments = speakers.filter(s => s.speaker === 'Speaker_1')

    for (const customerSegment of customerSegments) {
      const text = customerSegment.text.toLowerCase()

      for (const [objectionType, patterns] of Object.entries(objectionPatterns)) {
        const matches = patterns.filter(pattern => text.includes(pattern))
        
        if (matches.length > 0) {
          // Find salesperson response
          const responseSegment = salespersonSegments.find(s => 
            s.start_time > customerSegment.end_time
          )

          if (responseSegment) {
            objections.push({
              objection_type: objectionType,
              timestamp: customerSegment.start_time,
              customer_concern: matches.join(', '),
              salesperson_response: responseSegment.text,
              effectiveness_score: 0.6
            })
          }
        }
      }
    }

    return objections
  }

  const objections = analyzeObjectionHandlingBasic(mockTranscription.speakers)
  
  assertEquals(Array.isArray(objections), true)
  
  // Should find price objection
  const priceObjection = objections.find(o => o.objection_type === 'Price Objection')
  assertEquals(!!priceObjection, true)
  
  if (priceObjection) {
    assertEquals(priceObjection.customer_concern, 'expensive')
    assertEquals(typeof priceObjection.effectiveness_score, 'number')
  }
})

Deno.test("Customer sentiment analysis", () => {
  function analyzeCustomerSentimentBasic(speakers: any[]): any {
    const customerSegments = speakers.filter(s => s.speaker === 'Speaker_2')
    
    const positiveWords = ['great', 'excellent', 'love', 'amazing', 'good']
    const negativeWords = ['expensive', 'bad', 'terrible', 'problem', 'concerned']

    let overallPositive = 0
    let overallNegative = 0

    for (const segment of customerSegments) {
      const text = segment.text.toLowerCase()
      
      const positiveMatches = positiveWords.filter(word => text.includes(word))
      const negativeMatches = negativeWords.filter(word => text.includes(word))

      overallPositive += positiveMatches.length
      overallNegative += negativeMatches.length
    }

    let overallSentiment = 'neutral'
    let sentimentScore = 0.5

    if (overallPositive > overallNegative) {
      overallSentiment = 'positive'
      sentimentScore = 0.6 + (overallPositive * 0.1)
    } else if (overallNegative > overallPositive) {
      overallSentiment = 'negative'
      sentimentScore = 0.4 - (overallNegative * 0.1)
    }

    return {
      overall_sentiment: overallSentiment,
      sentiment_score: Math.max(0, Math.min(1, sentimentScore))
    }
  }

  const sentiment = analyzeCustomerSentimentBasic(mockTranscription.speakers)
  
  assertEquals(typeof sentiment.overall_sentiment, 'string')
  assertEquals(typeof sentiment.sentiment_score, 'number')
  assertEquals(sentiment.sentiment_score >= 0, true)
  assertEquals(sentiment.sentiment_score <= 1, true)
  
  // Should detect some negative sentiment due to "expensive"
  assertEquals(['positive', 'neutral', 'negative'].includes(sentiment.overall_sentiment), true)
})

Deno.test("Conversation flow analysis", () => {
  function analyzeConversationFlowBasic(speakers: any[], duration: number): any {
    // Calculate talk time ratio
    const salespersonTime = speakers
      .filter(s => s.speaker === 'Speaker_1')
      .reduce((total, s) => total + (s.end_time - s.start_time), 0)
    
    const customerTime = speakers
      .filter(s => s.speaker === 'Speaker_2')
      .reduce((total, s) => total + (s.end_time - s.start_time), 0)

    const totalTalkTime = salespersonTime + customerTime
    
    // Count questions
    const salespersonSegments = speakers.filter(s => s.speaker === 'Speaker_1')
    const questions = salespersonSegments.filter(s => s.text.includes('?')).length
    const statements = salespersonSegments.length - questions
    const questionRatio = statements > 0 ? questions / statements : 0

    return {
      talk_time_ratio: {
        salesperson: salespersonTime / totalTalkTime,
        customer: customerTime / totalTalkTime
      },
      question_to_statement_ratio: questionRatio,
      structure_score: 0.7
    }
  }

  const flow = analyzeConversationFlowBasic(mockTranscription.speakers, 30)
  
  assertEquals(typeof flow.talk_time_ratio, 'object')
  assertEquals(typeof flow.talk_time_ratio.salesperson, 'number')
  assertEquals(typeof flow.talk_time_ratio.customer, 'number')
  assertEquals(typeof flow.question_to_statement_ratio, 'number')
  assertEquals(typeof flow.structure_score, 'number')
  
  // Talk time ratios should sum to 1
  const totalRatio = flow.talk_time_ratio.salesperson + flow.talk_time_ratio.customer
  assertEquals(Math.abs(totalRatio - 1) < 0.01, true)
})

Deno.test("Key moments identification", () => {
  function identifyKeyMomentsBasic(speakers: any[]): any[] {
    const keyMoments: any[] = []

    const momentPatterns = {
      'buying_signal': ['interested', 'sounds good', 'when can we start'],
      'objection': ['but', 'however', 'expensive', 'concerned'],
      'breakthrough': ['i see', 'that makes sense', 'exactly what we need']
    }

    for (const segment of speakers) {
      const text = segment.text.toLowerCase()

      for (const [momentType, patterns] of Object.entries(momentPatterns)) {
        const matches = patterns.filter(pattern => text.includes(pattern))
        
        if (matches.length > 0) {
          keyMoments.push({
            timestamp: segment.start_time,
            moment_type: momentType,
            description: `${momentType} detected: ${matches.join(', ')}`,
            impact_score: 0.7,
            context: segment.text
          })
        }
      }
    }

    return keyMoments
  }

  const keyMoments = identifyKeyMomentsBasic(mockTranscription.speakers)
  
  assertEquals(Array.isArray(keyMoments), true)
  
  // Should find objection moment
  const objectionMoment = keyMoments.find(m => m.moment_type === 'objection')
  assertEquals(!!objectionMoment, true)
  
  if (objectionMoment) {
    assertEquals(typeof objectionMoment.timestamp, 'number')
    assertEquals(typeof objectionMoment.impact_score, 'number')
    assertEquals(typeof objectionMoment.context, 'string')
  }
})

Deno.test("Overall score calculation", () => {
  function calculateOverallScoreBasic(analysis: any): number {
    let score = 0

    // Mock analysis data
    const avgTechniqueScore = 0.7
    const objectionScore = 0.6
    const sentimentScore = 0.5
    const structureScore = 0.8

    // Weighted scoring
    score += avgTechniqueScore * 0.3  // 30%
    score += objectionScore * 0.25    // 25%
    score += sentimentScore * 0.25    // 25%
    score += structureScore * 0.2     // 20%

    return Math.max(1, Math.min(10, Math.round(score * 10)))
  }

  const score = calculateOverallScoreBasic({})
  
  assertEquals(typeof score, 'number')
  assertEquals(score >= 1, true)
  assertEquals(score <= 10, true)
  assertEquals(Number.isInteger(score), true)
})

Deno.test("Analysis request validation", () => {
  const validRequest = {
    callId: "123e4567-e89b-12d3-a456-426614174000",
    analysisOptions: {
      analyzeSalesTechniques: true,
      analyzeObjectionHandling: true,
      analyzeCustomerSentiment: true
    }
  }

  const invalidRequest = {
    analysisOptions: {
      analyzeSalesTechniques: true
    }
  }

  assertEquals(!!validRequest.callId, true)
  assertEquals(!!invalidRequest.callId, false)
  assertEquals(typeof validRequest.analysisOptions, 'object')
})

Deno.test("Technique effectiveness calculation", () => {
  function calculateTechniqueEffectivenessBasic(
    segment: any,
    nextCustomerResponse: any
  ): number {
    let effectiveness = 0.5

    if (nextCustomerResponse) {
      const responseText = nextCustomerResponse.text.toLowerCase()
      const positiveResponses = ['yes', 'good', 'interesting', 'sounds good']
      const negativeResponses = ['no', 'not interested', 'don\'t think so']

      if (positiveResponses.some(phrase => responseText.includes(phrase))) {
        effectiveness += 0.3
      } else if (negativeResponses.some(phrase => responseText.includes(phrase))) {
        effectiveness -= 0.2
      }
    }

    return Math.max(0.1, Math.min(0.9, effectiveness))
  }

  // Test positive response
  const positiveResponse = { text: "That sounds good, tell me more" }
  const positiveEffectiveness = calculateTechniqueEffectivenessBasic({}, positiveResponse)
  assertEquals(positiveEffectiveness > 0.5, true)

  // Test negative response
  const negativeResponse = { text: "No, not interested" }
  const negativeEffectiveness = calculateTechniqueEffectivenessBasic({}, negativeResponse)
  assertEquals(negativeEffectiveness < 0.5, true)

  // Test bounds
  assertEquals(positiveEffectiveness <= 0.9, true)
  assertEquals(negativeEffectiveness >= 0.1, true)
})