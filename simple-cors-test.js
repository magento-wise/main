// Simple CORS test
// Run this in your browser console

async function simpleCorsTest() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Simple CORS test...');

  // Test 1: Test the test-cors function (should work)
  console.log('📋 Test 1: test-cors function...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/test-cors`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({ test: true })
    });
    
    console.log('📋 test-cors response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ test-cors successful:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ test-cors failed:', errorText);
    }

  } catch (error) {
    console.error('❌ test-cors error:', error);
  }

  // Test 2: Test preflight for test-cors
  console.log('📋 Test 2: test-cors preflight...');
  try {
    const preflightResponse = await fetch(`${SUPABASE_URL}/functions/v1/test-cors`, {
      method: 'OPTIONS',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('📋 test-cors preflight response:', preflightResponse.status, preflightResponse.statusText);
    console.log('📋 test-cors preflight headers:', Object.fromEntries(preflightResponse.headers.entries()));

  } catch (error) {
    console.error('❌ test-cors preflight error:', error);
  }

  // Test 3: Test preflight for generate-full-article
  console.log('📋 Test 3: generate-full-article preflight...');
  try {
    const preflightResponse = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
      method: 'OPTIONS',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('📋 generate-full-article preflight response:', preflightResponse.status, preflightResponse.statusText);
    console.log('📋 generate-full-article preflight headers:', Object.fromEntries(preflightResponse.headers.entries()));

  } catch (error) {
    console.error('❌ generate-full-article preflight error:', error);
  }

  // Test 4: Direct POST to test-cors without preflight
  console.log('📋 Test 4: Direct POST to test-cors...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/test-cors`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({ test: true })
    });
    
    console.log('📋 Direct POST response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Direct POST successful:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Direct POST failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Direct POST error:', error);
  }

  console.log('✅ Simple CORS test completed');
}

// Run the test
simpleCorsTest(); 