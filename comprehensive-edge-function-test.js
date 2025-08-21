// Comprehensive Edge Function test
// Run this in your browser console

async function comprehensiveTest() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Starting comprehensive Edge Function test...');

  // Test 1: Basic connectivity test
  console.log('📋 Test 1: Basic connectivity...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/test-cors`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('📋 Basic connectivity response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Basic connectivity successful:', data);
    } else {
      console.error('❌ Basic connectivity failed:', response.status, response.statusText);
    }

  } catch (error) {
    console.error('❌ Basic connectivity error:', error);
  }

  // Test 2: CORS preflight test
  console.log('📋 Test 2: CORS preflight test...');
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
    console.error('❌ Preflight test error:', error);
  }

  // Test 3: Simple POST test
  console.log('📋 Test 3: Simple POST test...');
  try {
    const postResponse = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({
        test_mode: true,
        user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0'
      })
    });
    
    console.log('📋 POST response:', postResponse.status, postResponse.statusText);
    
    if (postResponse.ok) {
      const data = await postResponse.json();
      console.log('✅ POST test successful:', data);
    } else {
      const errorText = await postResponse.text();
      console.error('❌ POST test failed:', errorText);
    }

  } catch (error) {
    console.error('❌ POST test error:', error);
  }

  // Test 4: Process function test
  console.log('📋 Test 4: Process function test...');
  try {
    const processResponse = await fetch(`${SUPABASE_URL}/functions/v1/process-queued-articles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({
        test_mode: true
      })
    });
    
    console.log('📋 Process response:', processResponse.status, processResponse.statusText);
    
    if (processResponse.ok) {
      const data = await processResponse.json();
      console.log('✅ Process test successful:', data);
    } else {
      const errorText = await processResponse.text();
      console.error('❌ Process test failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Process test error:', error);
  }

  // Test 5: Network connectivity test
  console.log('📋 Test 5: Network connectivity test...');
  try {
    const networkResponse = await fetch('https://httpbin.org/get');
    console.log('📋 Network connectivity:', networkResponse.status, networkResponse.statusText);
    
    if (networkResponse.ok) {
      console.log('✅ Network connectivity successful');
    } else {
      console.error('❌ Network connectivity failed');
    }

  } catch (error) {
    console.error('❌ Network connectivity error:', error);
  }

  console.log('✅ Comprehensive test completed');
}

// Run the test
comprehensiveTest(); 