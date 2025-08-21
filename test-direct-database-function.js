// Test the direct database function
// Run this in your browser console

async function testDirectDatabaseFunction() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Testing direct database function...');

  // Test 1: Call the direct database function
  console.log('📋 Test 1: Direct database function...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/trigger_article_generation_directly`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        p_article_id: '1d08d9d6-47e7-45d8-823b-b2aebffa6e66' // Your stuck article
      })
    });
    
    console.log('📋 Direct function response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Direct function successful:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Direct function failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Direct function error:', error);
  }

  // Test 2: Check article status after trigger
  console.log('📋 Test 2: Check article status...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/articles?id=eq.1d08d9d6-47e7-45d8-823b-b2aebffa6e66&select=*`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });
    
    console.log('📋 Article status response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Article status:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Article status failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Article status error:', error);
  }

  console.log('✅ Direct database function test completed');
}

// Run the test
testDirectDatabaseFunction(); 