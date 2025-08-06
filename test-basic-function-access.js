// Basic function access test
// Run this in your browser console

async function testBasicFunctionAccess() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🧪 Testing basic function access...');

  // Test 1: Check if the Supabase URL is accessible
  console.log('📋 Test 1: Check Supabase URL...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });
    
    console.log('📋 Supabase URL response:', response.status, response.statusText);
    
    if (response.ok) {
      console.log('✅ Supabase URL accessible');
    } else {
      console.error('❌ Supabase URL not accessible');
    }

  } catch (error) {
    console.error('❌ Supabase URL error:', error);
  }

  // Test 2: Check if functions endpoint exists
  console.log('📋 Test 2: Check functions endpoint...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('📋 Functions endpoint response:', response.status, response.statusText);
    
    if (response.ok) {
      console.log('✅ Functions endpoint accessible');
    } else {
      console.error('❌ Functions endpoint not accessible');
    }

  } catch (error) {
    console.error('❌ Functions endpoint error:', error);
  }

  // Test 3: Try to access a non-existent function
  console.log('📋 Test 3: Check non-existent function...');
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/non-existent-function`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('📋 Non-existent function response:', response.status, response.statusText);
    
    if (response.status === 404) {
      console.log('✅ Functions endpoint working (404 for non-existent function)');
    } else {
      console.log('📋 Unexpected response for non-existent function');
    }

  } catch (error) {
    console.error('❌ Non-existent function error:', error);
  }

  // Test 4: Check if we can access the database directly
  console.log('📋 Test 4: Check database access...');
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/articles?select=id&limit=1`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });
    
    console.log('📋 Database access response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Database accessible, found articles:', data.length);
    } else {
      console.error('❌ Database not accessible');
    }

  } catch (error) {
    console.error('❌ Database access error:', error);
  }

  console.log('✅ Basic function access test completed');
}

// Run the test
testBasicFunctionAccess(); 