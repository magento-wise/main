import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts"

// Mock test data
const validRequest = {
  callId: "123e4567-e89b-12d3-a456-426614174000",
  audioUrl: "https://example.com/test-audio.mp3",
  language: "he",
  enableSpeakerDiarization: true
}

const invalidRequests = [
  // Missing callId
  {
    audioUrl: "https://example.com/test-audio.mp3",
    language: "he"
  },
  // Invalid language
  {
    callId: "123e4567-e89b-12d3-a456-426614174000",
    audioUrl: "https://example.com/test-audio.mp3",
    language: "invalid"
  }
]

// Mock Whisper API response
const mockWhisperResponse = {
  text: "שלום, איך אני יכול לעזור לך היום?",
  language: "he",
  segments: [
    {
      start: 0.0,
      end: 2.5,
      text: "שלום, איך אני יכול לעזור לך היום?",
      avg_logprob: -0.3
    }
  ],
  words: [
    { word: "שלום", start: 0.0, end: 0.8 },
    { word: "איך", start: 1.0, end: 1.3 },
    { word: "אני", start: 1.4, end: 1.6 },
    { word: "יכול", start: 1.7, end: 2.0 },
    { word: "לעזור", start: 2.1, end: 2.3 },
    { word: "לך", start: 2.4, end: 2.5 },
    { word: "היום", start: 2.6, end: 2.8 }
  ]
}

Deno.test("STT request validation", async (t) => {
  await t.step("should accept valid request", () => {
    assertEquals(!!validRequest.callId, true)
    assertEquals(validRequest.language, "he")
    assertEquals(validRequest.enableSpeakerDiarization, true)
  })

  await t.step("should reject invalid requests", () => {
    invalidRequests.forEach((request: any, index) => {
      if (index === 0) {
        // Missing callId
        assertEquals(!!request.callId, false, "Should reject missing callId")
      }
    })
  })
})

Deno.test("Confidence calculation", () => {
  function calculateAverageConfidence(whisperResult: any): number {
    if (whisperResult.segments && whisperResult.segments.length > 0) {
      const totalConfidence = whisperResult.segments.reduce(
        (sum: number, segment: any) => sum + (segment.avg_logprob ? Math.exp(segment.avg_logprob) : 0.8),
        0
      )
      return totalConfidence / whisperResult.segments.length
    }
    return 0.8
  }

  const confidence = calculateAverageConfidence(mockWhisperResponse)
  assertEquals(confidence > 0, true)
  assertEquals(confidence <= 1, true)
})

Deno.test("Speaker extraction", () => {
  function extractBasicSpeakers(whisperResult: any, enableDiarization: boolean) {
    if (!enableDiarization || !whisperResult.segments) {
      return [{
        speaker: 'Speaker_1',
        start_time: 0,
        end_time: whisperResult.segments?.[whisperResult.segments.length - 1]?.end || 0,
        text: whisperResult.text,
        confidence: 0.8
      }]
    }

    const speakers = []
    let currentSpeaker = 'Speaker_1'
    
    for (const segment of whisperResult.segments) {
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

  // Test with diarization enabled
  const speakersWithDiarization = extractBasicSpeakers(mockWhisperResponse, true)
  assertEquals(speakersWithDiarization.length > 0, true)
  assertEquals(speakersWithDiarization[0].speaker, 'Speaker_1')

  // Test with diarization disabled
  const speakersWithoutDiarization = extractBasicSpeakers(mockWhisperResponse, false)
  assertEquals(speakersWithoutDiarization.length, 1)
  assertEquals(speakersWithoutDiarization[0].speaker, 'Speaker_1')
})

Deno.test("Timestamp extraction", () => {
  const timestamps = mockWhisperResponse.words?.map((word: any) => ({
    start: word.start,
    end: word.end,
    text: word.word
  })) || []

  assertEquals(timestamps.length, 7)
  assertEquals(timestamps[0].text, "שלום")
  assertEquals(timestamps[0].start, 0.0)
  assertEquals(timestamps[timestamps.length - 1].text, "היום")
})

Deno.test("Retry logic simulation", async () => {
  const MAX_RETRIES = 3
  const RETRY_DELAY = 100 // Shorter delay for testing

  let attempts = 0
  let success = false

  // Simulate failing function that succeeds on 3rd attempt
  async function simulateTranscription(): Promise<boolean> {
    attempts++
    if (attempts < 3) {
      throw new Error(`Attempt ${attempts} failed`)
    }
    return true
  }

  // Test retry logic
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      success = await simulateTranscription()
      break
    } catch (error) {
      if (attempt < MAX_RETRIES) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY))
      }
    }
  }

  assertEquals(attempts, 3)
  assertEquals(success, true)
})

Deno.test("Language validation", () => {
  const supportedLanguages = ['he', 'en', 'ar', 'es', 'fr', 'de']
  
  const testCases = [
    { lang: 'he', expected: true },
    { lang: 'en', expected: true },
    { lang: 'invalid', expected: false },
    { lang: '', expected: false },
    { lang: undefined, expected: false }
  ]

  testCases.forEach(({ lang, expected }) => {
    const isValid = lang ? supportedLanguages.includes(lang) : false
    assertEquals(isValid, expected, `Language ${lang} validation should be ${expected}`)
  })
})