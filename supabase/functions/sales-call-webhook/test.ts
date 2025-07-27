import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts"

// Mock test data
const validPayload = {
  call_id: "unique-call-identifier",
  caller_number: "+1234567890",
  callee_number: "+0987654321",
  duration: 120,
  recording_url: "https://your-pbx.com/recordings/call123.mp3",
  call_direction: "inbound" as const,
  agent_id: "123e4567-e89b-12d3-a456-426614174000",
  timestamp: "2024-01-15T10:30:00Z"
}

const invalidPayloads = [
  // Missing agent_id
  {
    call_id: "unique-call-identifier",
    caller_number: "+1234567890",
    callee_number: "+0987654321",
    duration: 120,
    recording_url: "https://your-pbx.com/recordings/call123.mp3",
    call_direction: "inbound",
    timestamp: "2024-01-15T10:30:00Z"
  },
  // Missing recording_url
  {
    call_id: "unique-call-identifier",
    caller_number: "+1234567890",
    callee_number: "+0987654321",
    duration: 120,
    call_direction: "inbound",
    agent_id: "123e4567-e89b-12d3-a456-426614174000",
    timestamp: "2024-01-15T10:30:00Z"
  },
  // Invalid audio format
  {
    call_id: "unique-call-identifier",
    caller_number: "+1234567890",
    callee_number: "+0987654321",
    duration: 120,
    recording_url: "https://your-pbx.com/recordings/call123.txt",
    call_direction: "inbound",
    agent_id: "123e4567-e89b-12d3-a456-426614174000",
    timestamp: "2024-01-15T10:30:00Z"
  },
  // Invalid call direction
  {
    call_id: "unique-call-identifier",
    caller_number: "+1234567890",
    callee_number: "+0987654321",
    duration: 120,
    recording_url: "https://your-pbx.com/recordings/call123.mp3",
    call_direction: "invalid",
    agent_id: "123e4567-e89b-12d3-a456-426614174000",
    timestamp: "2024-01-15T10:30:00Z"
  }
]

Deno.test("Webhook validation tests", async (t) => {
  await t.step("should accept valid payload", () => {
    // Test payload validation logic
    const hasRequiredFields = validPayload.agent_id && validPayload.recording_url && validPayload.call_id
    assertEquals(hasRequiredFields, true)
    
    const audioUrl = validPayload.recording_url.toLowerCase()
    const fileExtension = audioUrl.split('.').pop()
    const allowedFormats = ['mp3', 'wav', 'm4a', 'aac', 'ogg']
    assertEquals(allowedFormats.includes(fileExtension!), true)
    
    const validDirections = ['inbound', 'outbound']
    assertEquals(validDirections.includes(validPayload.call_direction), true)
  })

  await t.step("should reject invalid payloads", () => {
    invalidPayloads.forEach((payload: any, index) => {
      const hasRequiredFields = payload.agent_id && payload.recording_url && payload.call_id
      
      if (index < 2) {
        // First two should fail required fields check
        assertEquals(hasRequiredFields, false, `Payload ${index} should fail required fields check`)
      }
      
      if (index === 2 && payload.recording_url) {
        // Third should fail format check
        const fileExtension = payload.recording_url.toLowerCase().split('.').pop()
        const allowedFormats = ['mp3', 'wav', 'm4a', 'aac', 'ogg']
        assertEquals(allowedFormats.includes(fileExtension!), false, "Should reject invalid format")
      }
      
      if (index === 3 && payload.call_direction) {
        // Fourth should fail direction check
        const validDirections = ['inbound', 'outbound']
        assertEquals(validDirections.includes(payload.call_direction), false, "Should reject invalid direction")
      }
    })
  })
})

Deno.test("Audio format validation", () => {
  const testCases = [
    { url: "test.mp3", expected: true },
    { url: "test.wav", expected: true },
    { url: "test.m4a", expected: true },
    { url: "test.aac", expected: true },
    { url: "test.ogg", expected: true },
    { url: "test.txt", expected: false },
    { url: "test.pdf", expected: false },
    { url: "test", expected: false },
  ]

  const allowedFormats = ['mp3', 'wav', 'm4a', 'aac', 'ogg']
  
  testCases.forEach(({ url, expected }) => {
    const fileExtension = url.toLowerCase().split('.').pop()
    const isValid = fileExtension ? allowedFormats.includes(fileExtension) : false
    assertEquals(isValid, expected, `URL ${url} validation should be ${expected}`)
  })
})

Deno.test("File size validation", () => {
  const maxSize = 100 * 1024 * 1024 // 100MB
  
  const testCases = [
    { size: 1024, expected: true },
    { size: 50 * 1024 * 1024, expected: true },
    { size: 100 * 1024 * 1024, expected: true },
    { size: 101 * 1024 * 1024, expected: false },
    { size: 200 * 1024 * 1024, expected: false },
  ]
  
  testCases.forEach(({ size, expected }) => {
    const isValid = size <= maxSize
    assertEquals(isValid, expected, `Size ${size} validation should be ${expected}`)
  })
})