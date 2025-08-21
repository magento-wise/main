// Test script to debug the generate-full-article function call
// Run this in the browser console to test the function

async function testFunctionCall() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  try {
    console.log('🧪 Testing function call...');
    
    // First, test the CORS preflight
    const preflightResponse = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
      method: 'OPTIONS',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('📋 Preflight response:', preflightResponse.status, preflightResponse.statusText);
    console.log('📋 Preflight headers:', Object.fromEntries(preflightResponse.headers.entries()));
    
    // Now test the actual function call
    const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({
        test_mode: true,
        user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0' // Replace with actual user ID
      })
    });
    
    console.log('📋 Function response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Function call successful:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Function call failed:', errorText);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testFunctionCall(); 