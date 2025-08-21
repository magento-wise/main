// Simple function test to debug the 400 error
// Run this in your browser console

async function simpleFunctionTest() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Simple function test...');

  // Test 1: Check if function exists
  console.log('📋 Test 1: Checking if function exists...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/trigger_article_generation_directly`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        p_article_id: '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'
      })
    });

    console.log('📋 Response status:', response.status);
    console.log('📋 Response headers:', response.headers);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Function exists and works:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Function test failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Function test error:', error);
  }

  // Test 2: Check processing_events table
  console.log('📋 Test 2: Checking processing_events table...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/processing_events?select=*&limit=1`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });

    console.log('📋 Processing events response:', response.status);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Processing events accessible:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Processing events failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Processing events error:', error);
  }

  // Test 3: Check articles table
  console.log('📋 Test 3: Checking articles table...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/articles?select=*&limit=1`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });

    console.log('📋 Articles response:', response.status);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Articles accessible:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Articles failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Articles error:', error);
  }

  console.log('✅ Simple function test completed!');
}

// Run the test
simpleFunctionTest(); 