// Test the no-CORS function
// Run this in your browser console

async function testNoCorsFunction() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Testing no-CORS function...');

  // Test 1: Test the no-CORS function
  console.log('📋 Test 1: No-CORS function...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-article-no-cors`, {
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
    
    console.log('📋 No-CORS response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ No-CORS function successful:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ No-CORS function failed:', errorText);
    }

  } catch (error) {
    console.error('❌ No-CORS function error:', error);
  }

  // Test 2: Test with actual article ID
  console.log('📋 Test 2: No-CORS with actual article...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-article-no-cors`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({
        article_id: '1d08d9d6-47e7-45d8-823b-b2aebffa6e66', // Your stuck article
        user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0'
      })
    });
    
    console.log('📋 No-CORS with article response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ No-CORS with article successful:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ No-CORS with article failed:', errorText);
    }

  } catch (error) {
    console.error('❌ No-CORS with article error:', error);
  }

  console.log('✅ No-CORS function test completed');
}

// Run the test
testNoCorsFunction(); 