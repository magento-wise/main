// Test CORS configuration
// Run this in your browser console

async function testCORSConfiguration() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Testing CORS configuration...');

  // Test 1: Test the test-cors function
  console.log('📋 Testing test-cors function...');
  try {
    const corsResponse = await fetch(`${SUPABASE_URL}/functions/v1/test-cors`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({ test: true })
    });
    
    console.log('📋 CORS test response:', corsResponse.status, corsResponse.statusText);
    console.log('📋 CORS headers:', Object.fromEntries(corsResponse.headers.entries()));
    
    if (corsResponse.ok) {
      const corsData = await corsResponse.json();
      console.log('✅ CORS test successful:', corsData);
    } else {
      const errorText = await corsResponse.text();
      console.error('❌ CORS test failed:', errorText);
    }

  } catch (error) {
    console.error('❌ CORS test failed:', error);
  }

  // Test 2: Test preflight request
  console.log('📋 Testing preflight request...');
  try {
    const preflightResponse = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
      method: 'OPTIONS',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('📋 Preflight response:', preflightResponse.status, preflightResponse.statusText);
    console.log('📋 Preflight headers:', Object.fromEntries(preflightResponse.headers.entries()));

  } catch (error) {
    console.error('❌ Preflight test failed:', error);
  }

  // Test 3: Test with different headers
  console.log('📋 Testing with different headers...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Origin': 'https://lovable.dev'
      },
      body: JSON.stringify({
        test_mode: true
      })
    });
    
    console.log('📋 Response with Origin header:', response.status, response.statusText);

  } catch (error) {
    console.error('❌ Test with Origin header failed:', error);
  }
}

// Run the test
testCORSConfiguration(); 