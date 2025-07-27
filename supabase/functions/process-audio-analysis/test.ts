import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts"

// Mock test data
const mockTranscription = {
  transcription_text: "Hello, how can I help you today? I'm looking for a great solution for my business.",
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
    }
  ],
  timestamps: [
    { start: 0.0, end: 0.5, text: "Hello" },
    { start: 0.6, end: 0.8, text: "how" },
    { start: 0.9, end: 1.1, text: "can" },
    { start: 1.2, end: 1.3, text: "I" },
    { start: 1.4, end: 1.7, text: "help" },
    { start: 1.8, end: 2.0, text: "you" },
    { start: 2.1, end: 2.5, text: "today" }
  ]
}

const validRequest = {
  callId: "123e4567-e89b-12d3-a456-426614174000",
  audioUrl: "https://example.com/test-audio.mp3",
  analysisOptions: {
    analyzeTone: true,
    analyzeEmotions: true,
    analyzeSpeechRate: true,
    analyzeEnergyLevels: true,
    analyzePauses: true
  }
}

Deno.test("Audio analysis request validation", async (t) => {
  await t.step("should accept valid request", () => {
    assertEquals(!!validRequest.callId, true)
    assertEquals(validRequest.analysisOptions.analyzeTone, true)
    assertEquals(validRequest.analysisOptions.analyzeEmotions, true)
  })

  await t.step("should reject missing callId", () => {
    const invalidRequest = { audioUrl: "test.mp3" }
    assertEquals(!!invalidRequest.callId, false)
  })
})

Deno.test("Speech rate calculation", () => {
  function calculateSpeechRate(timestamps: any[]): number {
    if (!timestamps || timestamps.length === 0) return 0

    const totalDuration = timestamps[timestamps.length - 1].end - timestamps[0].start
    const totalWords = timestamps.length
    
    return totalWords / (totalDuration / 60)
  }

  const speechRate = calculateSpeechRate(mockTranscription.timestamps)
  assertEquals(speechRate > 0, true)
  
  // Should be reasonable words per minute (typically 120-180 WPM)
  assertEquals(speechRate > 50, true)
  assertEquals(speechRate < 500, true)
})

Deno.test("Pause analysis", () => {
  function analyzePauses(speakers: any[]): any {
    const pauses = []
    let totalPauseDuration = 0
    let longestPause = 0

    for (let i = 1; i < speakers.length; i++) {
      const pauseDuration = speakers[i].start_time - speakers[i - 1].end_time
      
      if (pauseDuration > 0.5) {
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

  const pauseAnalysis = analyzePauses(mockTranscription.speakers)
  assertEquals(typeof pauseAnalysis.total_pauses, "number")
  assertEquals(typeof pauseAnalysis.avg_pause_duration, "number")
  assertEquals(typeof pauseAnalysis.longest_pause, "number")
  assertEquals(Array.isArray(pauseAnalysis.pause_distribution), true)
})

Deno.test("Tone analysis", () => {
  function analyzeToneBasic(transcription: any): any {
    const text = transcription.transcription_text.toLowerCase()
    const speakers = transcription.speakers || []
    
    const positiveWords = ['great', 'excellent', 'perfect', 'wonderful', 'amazing', 'fantastic', 'good', 'yes', 'sure', 'absolutely']
    const negativeWords = ['no', 'not', 'never', 'bad', 'terrible', 'awful', 'wrong', 'problem', 'issue', 'difficult']
    
    const salespersonSegments = speakers.filter((s: any) => s.speaker === 'Speaker_1')
    const salespersonText = salespersonSegments.map((s: any) => s.text).join(' ').toLowerCase()
    
    const salespersonPositive = positiveWords.filter(word => salespersonText.includes(word)).length
    
    return {
      salesperson: {
        confidence: Math.min(0.9, 0.5 + (salespersonPositive * 0.1)),
        enthusiasm: Math.min(0.9, 0.4 + (salespersonPositive * 0.15)),
        professionalism: 0.7
      },
      customer: {
        engagement: 0.6,
        satisfaction: 0.7,
        interest: 0.8
      }
    }
  }

  const toneAnalysis = analyzeToneBasic(mockTranscription)
  
  // Check structure
  assertEquals(typeof toneAnalysis.salesperson, "object")
  assertEquals(typeof toneAnalysis.customer, "object")
  
  // Check value ranges (0-1)
  assertEquals(toneAnalysis.salesperson.confidence >= 0, true)
  assertEquals(toneAnalysis.salesperson.confidence <= 1, true)
  assertEquals(toneAnalysis.customer.engagement >= 0, true)
  assertEquals(toneAnalysis.customer.engagement <= 1, true)
})

Deno.test("Emotion detection", () => {
  function analyzeEmotionsBasic(transcription: any): any[] {
    const speakers = transcription.speakers || []
    const emotions: any[] = []
    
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
        neutral: 0.5
      }
      
      // Find matches
      for (const [emotion, words] of Object.entries(emotionPatterns)) {
        const matches = words.filter(word => text.includes(word)).length
        emotionScores[emotion as keyof typeof emotionScores] += matches * 0.3
      }
      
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

  const emotions = analyzeEmotionsBasic(mockTranscription)
  
  assertEquals(Array.isArray(emotions), true)
  assertEquals(emotions.length, mockTranscription.speakers.length)
  
  if (emotions.length > 0) {
    const emotion = emotions[0]
    assertEquals(typeof emotion.timestamp, "number")
    assertEquals(typeof emotion.speaker, "string")
    assertEquals(typeof emotion.dominant_emotion, "string")
    assertEquals(typeof emotion.intensity, "number")
    assertEquals(typeof emotion.emotions, "object")
  }
})

Deno.test("Energy level analysis", () => {
  function analyzeEnergyLevelsBasic(transcription: any): any[] {
    const speakers = transcription.speakers || []
    const energyLevels = []
    
    const timeWindow = 10
    const duration = speakers.length > 0 ? speakers[speakers.length - 1].end_time : 0
    
    for (let time = 0; time < duration; time += timeWindow) {
      const windowSegments = speakers.filter((s: any) => 
        s.start_time >= time && s.start_time < time + timeWindow
      )
      
      let salespersonEnergy = 0.5
      let customerEnergy = 0.5
      
      for (const segment of windowSegments) {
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

  const energyLevels = analyzeEnergyLevelsBasic(mockTranscription)
  
  assertEquals(Array.isArray(energyLevels), true)
  
  if (energyLevels.length > 0) {
    const energy = energyLevels[0]
    assertEquals(typeof energy.timestamp, "number")
    assertEquals(typeof energy.salesperson_energy, "number")
    assertEquals(typeof energy.customer_energy, "number")
    
    // Energy levels should be between 0 and 1
    assertEquals(energy.salesperson_energy >= 0, true)
    assertEquals(energy.salesperson_energy <= 1, true)
    assertEquals(energy.customer_energy >= 0, true)
    assertEquals(energy.customer_energy <= 1, true)
  }
})

Deno.test("Voice quality analysis", () => {
  function analyzeVoiceQualityBasic(transcription: any): any {
    const speakers = transcription.speakers || []
    
    const salespersonSegments = speakers.filter((s: any) => s.speaker === 'Speaker_1')
    const customerSegments = speakers.filter((s: any) => s.speaker === 'Speaker_2')
    
    const analyzeSpeakerQuality = (segments: any[]) => {
      if (segments.length === 0) return { clarity: 0.5, volume_consistency: 0.5, pitch_variation: 0.5, speaking_rate_consistency: 0.5 }
      
      const avgConfidence = segments.reduce((sum, s) => sum + (s.confidence || 0.8), 0) / segments.length
      
      return {
        clarity: Math.min(0.9, avgConfidence),
        volume_consistency: Math.min(0.9, 0.6 + (avgConfidence * 0.2)),
        pitch_variation: 0.6,
        speaking_rate_consistency: 0.7
      }
    }
    
    return {
      salesperson: analyzeSpeakerQuality(salespersonSegments),
      customer: analyzeSpeakerQuality(customerSegments)
    }
  }

  const voiceQuality = analyzeVoiceQualityBasic(mockTranscription)
  
  assertEquals(typeof voiceQuality.salesperson, "object")
  assertEquals(typeof voiceQuality.customer, "object")
  
  // Check salesperson metrics
  assertEquals(typeof voiceQuality.salesperson.clarity, "number")
  assertEquals(typeof voiceQuality.salesperson.volume_consistency, "number")
  assertEquals(voiceQuality.salesperson.clarity >= 0, true)
  assertEquals(voiceQuality.salesperson.clarity <= 1, true)
  
  // Check customer metrics
  assertEquals(typeof voiceQuality.customer.clarity, "number")
  assertEquals(typeof voiceQuality.customer.volume_consistency, "number")
  assertEquals(voiceQuality.customer.clarity >= 0, true)
  assertEquals(voiceQuality.customer.clarity <= 1, true)
})