// Test the trigger_article_generation_directly function
// Run this in your browser console

async function testTriggerFunction() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Testing trigger_article_generation_directly function...');

  // Test the function with a real article ID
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

    console.log('📋 Trigger function response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Trigger function successful:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Trigger function failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Trigger function error:', error);
  }

  // Test with a non-existent article ID
  console.log('📋 Testing with non-existent article...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/trigger_article_generation_directly`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        p_article_id: '00000000-0000-0000-0000-000000000000' // Non-existent
      })
    });

    console.log('📋 Non-existent article response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Non-existent article test:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Non-existent article test failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Non-existent article test error:', error);
  }

  console.log('✅ Trigger function test completed!');
}

// Run the test
testTriggerFunction(); 