import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from '@/components/theme/ThemeProvider'

// Create a custom render function that includes providers
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        cacheTime: 0,
      },
    },
  })

  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </QueryClientProvider>
    </BrowserRouter>
  )
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options })

// Mock data generators
export const createMockCall = (overrides = {}) => ({
  id: '1',
  customer_info: {
    caller_number: '+972501234567',
    callee_number: '+972509876543',
    call_direction: 'outbound' as const
  },
  call_duration: 1800,
  created_at: '2024-01-15T10:30:00Z',
  status: 'completed' as const,
  overall_score: 8.5,
  transcript: 'שלום, אני מתקשר בנוגע להצעה שלכם...',
  analysis_results: {
    sentiment_analysis: {
      overall_sentiment: 'positive',
      confidence: 0.85
    },
    sales_techniques: ['rapport_building', 'needs_assessment'],
    objections_handled: ['price_concern'],
    talk_time_ratio: 0.6
  },
  recommendations: [
    {
      type: 'improvement',
      category: 'closing',
      description: 'נסה לסגור את השיחה בצורה יותר החלטית',
      example: 'אז מה אתה אומר, נתחיל השבוע?'
    }
  ],
  ...overrides
})

export const createMockQueueJob = (overrides = {}) => ({
  id: '1',
  call_id: '1',
  job_type: 'speech_to_text' as const,
  priority: 'normal' as const,
  status: 'pending' as const,
  config: {},
  progress_percentage: 0,
  current_step: undefined,
  total_steps: 1,
  created_at: '2024-01-15T10:30:00Z',
  started_at: undefined,
  completed_at: undefined,
  estimated_completion: undefined,
  worker_id: undefined,
  worker_instance: undefined,
  error_message: undefined,
  error_details: undefined,
  retry_count: 0,
  max_retries: 3,
  depends_on: [],
  metadata: {},
  ...overrides
})

export const createMockUser = (overrides = {}) => ({
  id: 'mock-user-id',
  email: 'test@example.com',
  role: 'user',
  created_at: '2024-01-01T00:00:00Z',
  ...overrides
})

// Wait utilities
export const waitForLoadingToFinish = () => 
  new Promise(resolve => setTimeout(resolve, 0))

// Mock file for testing file uploads
export const createMockFile = (name = 'test.mp3', type = 'audio/mpeg') => {
  const file = new File(['mock audio content'], name, { type })
  return file
}

// Mock audio context for audio-related tests
export const mockAudioContext = () => {
  const mockContext = {
    createAnalyser: vi.fn(() => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      getByteFrequencyData: vi.fn(),
      frequencyBinCount: 1024,
      fftSize: 2048,
    })),
    createGain: vi.fn(() => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      gain: { value: 1 },
    })),
    createOscillator: vi.fn(() => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      frequency: { value: 440 },
    })),
    decodeAudioData: vi.fn(() => Promise.resolve({
      length: 44100,
      sampleRate: 44100,
      numberOfChannels: 2,
      getChannelData: vi.fn(() => new Float32Array(44100)),
    })),
    destination: {},
    sampleRate: 44100,
    currentTime: 0,
    state: 'running',
    suspend: vi.fn(),
    resume: vi.fn(),
    close: vi.fn(),
  }

  global.AudioContext = vi.fn(() => mockContext)
  global.webkitAudioContext = vi.fn(() => mockContext)
  
  return mockContext
}

// Export everything including the custom render
export * from '@testing-library/react'
export { customRender as render }