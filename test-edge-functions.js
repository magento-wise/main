// Test Edge Functions directly
// Run this in your browser console

async function testEdgeFunctions() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Testing Edge Functions...');

  try {
    // Test 1: Test CORS function
    console.log('📋 Testing CORS function...');
    const corsResponse = await fetch(`${SUPABASE_URL}/functions/v1/test-cors`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({ test: true })
    });
    
    console.log('📋 CORS function response:', corsResponse.status, corsResponse.statusText);
    if (corsResponse.ok) {
      const corsData = await corsResponse.json();
      console.log('✅ CORS function working:', corsData);
    } else {
      console.error('❌ CORS function failed:', await corsResponse.text());
    }

    // Test 2: Test generate-full-article function
    console.log('📋 Testing generate-full-article function...');
    const articleResponse = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({
        test_mode: true,
        user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0', // Replace with actual user ID
        article_id: '1d08d9d6-47e7-45d8-823b-b2aebffa6e66' // Your stuck article ID
      })
    });
    
    console.log('📋 Article function response:', articleResponse.status, articleResponse.statusText);
    if (articleResponse.ok) {
      const articleData = await articleResponse.json();
      console.log('✅ Article function working:', articleData);
    } else {
      const errorText = await articleResponse.text();
      console.error('❌ Article function failed:', errorText);
    }

    // Test 3: Test process-queued-articles function
    console.log('📋 Testing process-queued-articles function...');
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
    
    console.log('📋 Process function response:', processResponse.status, processResponse.statusText);
    if (processResponse.ok) {
      const processData = await processResponse.json();
      console.log('✅ Process function working:', processData);
    } else {
      const errorText = await processResponse.text();
      console.error('❌ Process function failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testEdgeFunctions(); 