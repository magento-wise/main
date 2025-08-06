// Test Dual ID System - Verify seamless user_id OR customer_id support
// Run this in your browser console to test the dual ID system

async function testDualIdSystem() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Testing Dual ID System...');

  // Test 1: Check if dual ID views exist
  console.log('📋 Test 1: Checking dual ID views...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/processing_events_dual?select=*&limit=1`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });

    console.log('📋 Dual ID view response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Dual ID view working:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Dual ID view failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Dual ID view error:', error);
  }

  // Test 2: Test helper functions
  console.log('📋 Test 2: Testing helper functions...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_effective_user_id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        p_user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0',
        p_customer_id: null
      })
    });

    console.log('📋 Helper function response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Helper function working:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Helper function failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Helper function error:', error);
  }

  // Test 3: Test dual ID insert function
  console.log('📋 Test 3: Testing dual ID insert function...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/insert_processing_events_dual`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        p_article_id: '1d08d9d6-47e7-45d8-823b-b2aebffa6e66',
        p_user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0',
        p_customer_id: null,
        p_event_type: 'dual_id_test',
        p_progress_percentage: 50
      })
    });

    console.log('📋 Dual ID insert response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Dual ID insert working:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Dual ID insert failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Dual ID insert error:', error);
  }

  // Test 4: Test dual ID update function
  console.log('📋 Test 4: Testing dual ID update function...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/update_article_dual`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        p_article_id: '1d08d9d6-47e7-45d8-823b-b2aebffa6e66',
        p_user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0',
        p_customer_id: null,
        p_status: 'generating',
        p_workflow_stage: 'generating_content'
      })
    });

    console.log('📋 Dual ID update response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Dual ID update working:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Dual ID update failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Dual ID update error:', error);
  }

  // Test 5: Check current data with dual ID support
  console.log('📋 Test 5: Checking current data with dual ID...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/articles_dual?select=*&limit=5`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });

    console.log('📋 Articles dual response:', response.status, response.statusText);

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Articles with dual ID:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Articles dual failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Articles dual error:', error);
  }

  console.log('✅ Dual ID system test completed!');
}

// Test the dual ID system
testDualIdSystem(); 