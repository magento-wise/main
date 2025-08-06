// Test Fetch Fixes - Verify all fetch errors are resolved
// Run this in your browser console

async function testFetchFixes() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Testing fetch fixes...');

  // Test 1: Fetch processing events
  console.log('📋 Test 1: Fetching processing events...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/processing_events?select=*&limit=5`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });

    console.log('📋 Processing events response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Processing events fetch successful:', data.length, 'records');
    } else {
      const errorText = await response.text();
      console.error('❌ Processing events fetch failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Processing events fetch error:', error);
  }

  // Test 2: Fetch articles
  console.log('📋 Test 2: Fetching articles...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/articles?select=*&limit=5`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });

    console.log('📋 Articles response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Articles fetch successful:', data.length, 'records');
    } else {
      const errorText = await response.text();
      console.error('❌ Articles fetch failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Articles fetch error:', error);
  }

  // Test 3: Test safe functions
  console.log('📋 Test 3: Testing safe functions...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_processing_articles_safe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        p_user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0'
      })
    });

    console.log('📋 Safe function response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Safe function successful:', data.length, 'records');
    } else {
      const errorText = await response.text();
      console.error('❌ Safe function failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Safe function error:', error);
  }

  // Test 4: Test trigger function
  console.log('📋 Test 4: Testing trigger function...');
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

  // Test 5: Test article previews
  console.log('📋 Test 5: Testing article previews...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/article_previews?select=*&limit=5`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });

    console.log('📋 Article previews response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Article previews fetch successful:', data.length, 'records');
    } else {
      const errorText = await response.text();
      console.error('❌ Article previews fetch failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Article previews fetch error:', error);
  }

  console.log('✅ Fetch fixes test completed!');
}

// Run the test
testFetchFixes(); 