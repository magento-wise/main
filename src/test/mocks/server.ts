import { setupServer } from 'msw/node'
import { http, HttpResponse } from 'msw'

// Mock data
const mockCalls = [
  {
    id: '1',
    customer_info: {
      caller_number: '+972501234567',
      callee_number: '+972509876543',
      call_direction: 'outbound'
    },
    call_duration: 1800,
    created_at: '2024-01-15T10:30:00Z',
    status: 'completed',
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
    ]
  }
]

const mockQueueJobs = [
  {
    id: '1',
    call_id: '1',
    job_type: 'speech_to_text',
    priority: 'normal',
    status: 'completed',
    progress_percentage: 100,
    created_at: '2024-01-15T10:30:00Z'
  }
]

// Define request handlers
export const handlers = [
  // Sales calls endpoints
  http.get('/api/sales_calls', () => {
    return HttpResponse.json(mockCalls)
  }),

  http.get('/api/sales_calls/:id', ({ params }) => {
    const call = mockCalls.find(c => c.id === params.id)
    if (!call) {
      return new HttpResponse(null, { status: 404 })
    }
    return HttpResponse.json(call)
  }),

  http.post('/api/sales_calls', async ({ request }) => {
    const newCall = await request.json()
    const call = {
      id: String(mockCalls.length + 1),
      ...newCall,
      created_at: new Date().toISOString(),
      status: 'processing'
    }
    mockCalls.push(call)
    return HttpResponse.json(call, { status: 201 })
  }),

  // Queue endpoints
  http.get('/api/processing_queue', () => {
    return HttpResponse.json(mockQueueJobs)
  }),

  http.post('/api/processing_queue', async ({ request }) => {
    const newJob = await request.json()
    const job = {
      id: String(mockQueueJobs.length + 1),
      ...newJob,
      created_at: new Date().toISOString(),
      status: 'pending',
      progress_percentage: 0
    }
    mockQueueJobs.push(job)
    return HttpResponse.json(job, { status: 201 })
  }),

  // Supabase Edge Functions
  http.post('*/functions/v1/sales-call-webhook', async ({ request }) => {
    const body = await request.json()
    return HttpResponse.json({
      success: true,
      callId: 'mock-call-id',
      message: 'Call uploaded successfully'
    })
  }),

  http.post('*/functions/v1/process-speech-to-text', async ({ request }) => {
    const body = await request.json()
    return HttpResponse.json({
      success: true,
      transcript: 'Mock transcript text',
      confidence: 0.95,
      speakers: [
        { speaker: 'Agent', segments: [] },
        { speaker: 'Customer', segments: [] }
      ]
    })
  }),

  http.post('*/functions/v1/process-audio-analysis', async ({ request }) => {
    const body = await request.json()
    return HttpResponse.json({
      success: true,
      audio_analysis: {
        tone_analysis: {
          agent_tone: 'confident',
          customer_tone: 'interested'
        },
        speech_rate: 150,
        silence_ratio: 0.15,
        energy_level: 0.7
      }
    })
  }),

  http.post('*/functions/v1/analyze-sales-call', async ({ request }) => {
    const body = await request.json()
    return HttpResponse.json({
      success: true,
      analysis: {
        overall_score: 8.5,
        sentiment_analysis: {
          overall_sentiment: 'positive',
          confidence: 0.85
        },
        sales_techniques: ['rapport_building', 'needs_assessment'],
        objections_handled: ['price_concern']
      }
    })
  }),

  http.post('*/functions/v1/generate-recommendations', async ({ request }) => {
    const body = await request.json()
    return HttpResponse.json({
      success: true,
      recommendations: [
        {
          type: 'improvement',
          category: 'closing',
          description: 'נסה לסגור את השיחה בצורה יותר החלטית',
          example: 'אז מה אתה אומר, נתחיל השבוע?'
        }
      ]
    })
  }),

  http.post('*/functions/v1/queue-processor', () => {
    return HttpResponse.json({
      message: 'Queue processing initiated',
      workerId: 'test-worker',
      jobsStarted: 1
    })
  }),

  // Auth endpoints
  http.post('*/auth/v1/token', () => {
    return HttpResponse.json({
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
      user: {
        id: 'mock-user-id',
        email: 'test@example.com'
      }
    })
  }),
]

// Create server instance
export const server = setupServer(...handlers)