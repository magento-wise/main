// Test processing_events query fix
// Run this in your browser console

async function testProcessingEventsQuery() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Testing processing_events query fix...');

  // Test 1: Direct query with user_id (this was failing)
  console.log('📋 Test 1: Direct query with user_id...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/processing_events?select=*&user_id=eq.543ee13b-2aee-46c0-bfde-c3ec127f6af0&order=created_at.desc`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });

    console.log('📋 Processing events query response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Processing events query successful:', data.length, 'records');
    } else {
      const errorText = await response.text();
      console.error('❌ Processing events query failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Processing events query error:', error);
  }

  // Test 2: Test the safe function
  console.log('📋 Test 2: Testing safe function...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_processing_events_by_user_id`, {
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

  // Test 3: Test without user_id filter (should work)
  console.log('📋 Test 3: Query without user_id filter...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/processing_events?select=*&limit=5`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });

    console.log('📋 No filter response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ No filter query successful:', data.length, 'records');
    } else {
      const errorText = await response.text();
      console.error('❌ No filter query failed:', errorText);
    }

  } catch (error) {
    console.error('❌ No filter query error:', error);
  }

  // Test 4: Test with customer_id filter (alternative approach)
  console.log('📋 Test 4: Query with customer_id filter...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/processing_events?select=*&customer_id=not.is.null&limit=5`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });

    console.log('📋 Customer ID filter response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Customer ID filter query successful:', data.length, 'records');
    } else {
      const errorText = await response.text();
      console.error('❌ Customer ID filter query failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Customer ID filter query error:', error);
  }

  console.log('✅ Processing events query test completed!');
}

// Run the test
testProcessingEventsQuery(); 