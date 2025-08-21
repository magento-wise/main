// Test direct access to Edge Functions
// Run this in your browser console

async function testDirectAccess() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Testing direct access to Edge Functions...');

  // Test 1: Simple GET request to test-cors
  console.log('📋 Test 1: GET request to test-cors...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/test-cors`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('📋 GET response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ GET successful:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ GET failed:', errorText);
    }

  } catch (error) {
    console.error('❌ GET error:', error);
  }

  // Test 2: POST without Content-Type header
  console.log('📋 Test 2: POST without Content-Type...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/test-cors`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({ test: true })
    });
    
    console.log('📋 POST without Content-Type response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ POST without Content-Type successful:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ POST without Content-Type failed:', errorText);
    }

  } catch (error) {
    console.error('❌ POST without Content-Type error:', error);
  }

  // Test 3: Check if the function exists
  console.log('📋 Test 3: Check function existence...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/test-cors`, {
      method: 'HEAD',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('📋 HEAD response:', response.status, response.statusText);
    console.log('📋 HEAD headers:', Object.fromEntries(response.headers.entries()));

  } catch (error) {
    console.error('❌ HEAD error:', error);
  }

  // Test 4: Try a different approach - use fetch with mode: 'no-cors'
  console.log('📋 Test 4: Fetch with no-cors mode...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/test-cors`, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({ test: true })
    });
    
    console.log('📋 no-cors response:', response.status, response.statusText);
    console.log('📋 no-cors type:', response.type);

  } catch (error) {
    console.error('❌ no-cors error:', error);
  }

  console.log('✅ Direct access test completed');
}

// Run the test
testDirectAccess(); 