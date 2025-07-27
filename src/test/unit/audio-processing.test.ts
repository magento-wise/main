import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mockAudioContext } from '../utils'

// Mock audio processing functions
const analyzeAudioTone = (audioBuffer: AudioBuffer) => {
  const channelData = audioBuffer.getChannelData(0)
  let energy = 0
  
  for (let i = 0; i < channelData.length; i++) {
    energy += Math.abs(channelData[i])
  }
  
  const averageEnergy = energy / channelData.length
  
  return {
    energy_level: Math.min(averageEnergy * 10, 1), // Normalize to 0-1
    tone: averageEnergy > 0.1 ? 'confident' : 'calm',
    confidence: 0.85
  }
}

const calculateSpeechRate = (transcript: string, duration: number) => {
  const words = transcript.split(/\s+/).filter(word => word.length > 0)
  const wordsPerMinute = (words.length / duration) * 60
  
  return {
    words_per_minute: Math.round(wordsPerMinute),
    total_words: words.length,
    speech_rate_category: wordsPerMinute > 160 ? 'fast' : wordsPerMinute > 120 ? 'normal' : 'slow'
  }
}

const detectSilences = (audioBuffer: AudioBuffer, threshold = 0.01) => {
  const channelData = audioBuffer.getChannelData(0)
  const silences = []
  let silenceStart = null
  
  for (let i = 0; i < channelData.length; i++) {
    const sample = Math.abs(channelData[i])
    
    if (sample < threshold) {
      if (silenceStart === null) {
        silenceStart = i
      }
    } else {
      if (silenceStart !== null) {
        const duration = (i - silenceStart) / audioBuffer.sampleRate
        if (duration > 0.5) { // Only count silences longer than 0.5 seconds
          silences.push({
            start: silenceStart / audioBuffer.sampleRate,
            end: i / audioBuffer.sampleRate,
            duration
          })
        }
        silenceStart = null
      }
    }
  }
  
  return silences
}

const analyzeSpeakerSeparation = (audioBuffer: AudioBuffer) => {
  // Simple speaker separation based on channel analysis
  const leftChannel = audioBuffer.getChannelData(0)
  const rightChannel = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : leftChannel
  
  let leftEnergy = 0
  let rightEnergy = 0
  
  for (let i = 0; i < leftChannel.length; i++) {
    leftEnergy += Math.abs(leftChannel[i])
    rightEnergy += Math.abs(rightChannel[i])
  }
  
  const totalEnergy = leftEnergy + rightEnergy
  
  return {
    speaker_1_ratio: leftEnergy / totalEnergy,
    speaker_2_ratio: rightEnergy / totalEnergy,
    separation_confidence: Math.abs(leftEnergy - rightEnergy) / totalEnergy
  }
}

describe('Audio Processing Functions', () => {
  let mockContext: any
  let mockAudioBuffer: AudioBuffer

  beforeEach(() => {
    mockContext = mockAudioContext()
    
    // Create mock audio buffer
    mockAudioBuffer = {
      length: 44100, // 1 second at 44.1kHz
      sampleRate: 44100,
      numberOfChannels: 2,
      duration: 1,
      getChannelData: vi.fn((channel: number) => {
        // Generate mock audio data with some variation
        const data = new Float32Array(44100)
        for (let i = 0; i < data.length; i++) {
          // Create a sine wave with some noise
          data[i] = Math.sin(2 * Math.PI * 440 * i / 44100) * 0.5 + 
                   (Math.random() - 0.5) * 0.1
        }
        return data
      }),
      copyFromChannel: vi.fn(),
      copyToChannel: vi.fn()
    } as AudioBuffer
  })

  describe('analyzeAudioTone', () => {
    it('should analyze audio tone correctly', () => {
      const result = analyzeAudioTone(mockAudioBuffer)
      
      expect(result).toHaveProperty('energy_level')
      expect(result).toHaveProperty('tone')
      expect(result).toHaveProperty('confidence')
      
      expect(result.energy_level).toBeGreaterThanOrEqual(0)
      expect(result.energy_level).toBeLessThanOrEqual(1)
      expect(['confident', 'calm']).toContain(result.tone)
      expect(result.confidence).toBe(0.85)
    })

    it('should detect calm tone for low energy audio', () => {
      // Mock low energy audio
      mockAudioBuffer.getChannelData = vi.fn(() => {
        const data = new Float32Array(44100)
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.sin(2 * Math.PI * 440 * i / 44100) * 0.05 // Very low amplitude
        }
        return data
      })

      const result = analyzeAudioTone(mockAudioBuffer)
      expect(result.tone).toBe('calm')
    })

    it('should detect confident tone for high energy audio', () => {
      // Mock high energy audio
      mockAudioBuffer.getChannelData = vi.fn(() => {
        const data = new Float32Array(44100)
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.sin(2 * Math.PI * 440 * i / 44100) * 0.8 // High amplitude
        }
        return data
      })

      const result = analyzeAudioTone(mockAudioBuffer)
      expect(result.tone).toBe('confident')
    })
  })

  describe('calculateSpeechRate', () => {
    it('should calculate speech rate correctly', () => {
      const transcript = 'שלום אני מתקשר בנוגע להצעה שלכם לשירות החדש'
      const duration = 30 // 30 seconds
      
      const result = calculateSpeechRate(transcript, duration)
      
      expect(result).toHaveProperty('words_per_minute')
      expect(result).toHaveProperty('total_words')
      expect(result).toHaveProperty('speech_rate_category')
      
      expect(result.total_words).toBe(8)
      expect(result.words_per_minute).toBe(16) // (8 words / 30 seconds) * 60
      expect(result.speech_rate_category).toBe('slow')
    })

    it('should categorize speech rate correctly', () => {
      const fastTranscript = 'מילה '.repeat(200) // 200 words
      const normalTranscript = 'מילה '.repeat(100) // 100 words
      const slowTranscript = 'מילה '.repeat(50) // 50 words
      const duration = 60 // 1 minute

      const fastResult = calculateSpeechRate(fastTranscript, duration)
      const normalResult = calculateSpeechRate(normalTranscript, duration)
      const slowResult = calculateSpeechRate(slowTranscript, duration)

      expect(fastResult.speech_rate_category).toBe('fast')
      expect(normalResult.speech_rate_category).toBe('normal')
      expect(slowResult.speech_rate_category).toBe('slow')
    })

    it('should handle empty transcript', () => {
      const result = calculateSpeechRate('', 60)
      
      expect(result.total_words).toBe(0)
      expect(result.words_per_minute).toBe(0)
      expect(result.speech_rate_category).toBe('slow')
    })
  })

  describe('detectSilences', () => {
    it('should detect silences in audio', () => {
      // Mock audio with silence in the middle
      mockAudioBuffer.getChannelData = vi.fn(() => {
        const data = new Float32Array(44100)
        
        // First 0.3 seconds: audio
        for (let i = 0; i < 13230; i++) {
          data[i] = Math.sin(2 * Math.PI * 440 * i / 44100) * 0.5
        }
        
        // Next 0.4 seconds: silence (below threshold)
        for (let i = 13230; i < 30870; i++) {
          data[i] = 0.005 // Below threshold
        }
        
        // Last 0.3 seconds: audio
        for (let i = 30870; i < 44100; i++) {
          data[i] = Math.sin(2 * Math.PI * 440 * i / 44100) * 0.5
        }
        
        return data
      })

      const silences = detectSilences(mockAudioBuffer)
      
      expect(silences).toHaveLength(0) // 0.4 seconds is less than 0.5 second threshold
    })

    it('should detect long silences', () => {
      // Mock audio with long silence
      mockAudioBuffer.getChannelData = vi.fn(() => {
        const data = new Float32Array(44100)
        
        // First 0.2 seconds: audio
        for (let i = 0; i < 8820; i++) {
          data[i] = Math.sin(2 * Math.PI * 440 * i / 44100) * 0.5
        }
        
        // Next 0.6 seconds: silence
        for (let i = 8820; i < 35280; i++) {
          data[i] = 0.005
        }
        
        // Last 0.2 seconds: audio
        for (let i = 35280; i < 44100; i++) {
          data[i] = Math.sin(2 * Math.PI * 440 * i / 44100) * 0.5
        }
        
        return data
      })

      const silences = detectSilences(mockAudioBuffer)
      
      expect(silences).toHaveLength(1)
      expect(silences[0].duration).toBeCloseTo(0.6, 1)
    })

    it('should use custom threshold', () => {
      const customThreshold = 0.1
      const silences = detectSilences(mockAudioBuffer, customThreshold)
      
      // With higher threshold, more audio might be considered "silence"
      expect(Array.isArray(silences)).toBe(true)
    })
  })

  describe('analyzeSpeakerSeparation', () => {
    it('should analyze speaker separation for stereo audio', () => {
      // Mock stereo audio with different energy in each channel
      mockAudioBuffer.getChannelData = vi.fn((channel: number) => {
        const data = new Float32Array(44100)
        const amplitude = channel === 0 ? 0.8 : 0.3 // Left channel louder
        
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.sin(2 * Math.PI * 440 * i / 44100) * amplitude
        }
        return data
      })

      const result = analyzeSpeakerSeparation(mockAudioBuffer)
      
      expect(result).toHaveProperty('speaker_1_ratio')
      expect(result).toHaveProperty('speaker_2_ratio')
      expect(result).toHaveProperty('separation_confidence')
      
      expect(result.speaker_1_ratio).toBeGreaterThan(result.speaker_2_ratio)
      expect(result.speaker_1_ratio + result.speaker_2_ratio).toBeCloseTo(1, 2)
      expect(result.separation_confidence).toBeGreaterThan(0)
    })

    it('should handle mono audio', () => {
      // Mock mono audio (same data for both channels)
      mockAudioBuffer.numberOfChannels = 1
      
      const result = analyzeSpeakerSeparation(mockAudioBuffer)
      
      expect(result.speaker_1_ratio).toBeCloseTo(0.5, 1)
      expect(result.speaker_2_ratio).toBeCloseTo(0.5, 1)
      expect(result.separation_confidence).toBeCloseTo(0, 1)
    })
  })
})