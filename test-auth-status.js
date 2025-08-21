// Test authentication status
const SUPABASE_URL = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

async function testAuth() {
  console.log('Testing authentication...');
  
  try {
    // Test 1: Check if we can access the auth endpoint
    const authResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY
      }
    });
    
    console.log('Auth response status:', authResponse.status);
    console.log('Auth response headers:', Object.fromEntries(authResponse.headers.entries()));
    
    if (authResponse.ok) {
      const authData = await authResponse.json();
      console.log('Auth data:', authData);
    } else {
      console.log('Auth error:', await authResponse.text());
    }
    
    // Test 2: Check if we can access the customers table
    const customersResponse = await fetch(`${SUPABASE_URL}/rest/v1/customers?select=id,full_name,strategy_settings&user_id=eq.65517b9b-945c-4a94-8f99-e6bc2f57f511`, {
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'apikey': SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Customers response status:', customersResponse.status);
    console.log('Customers response headers:', Object.fromEntries(customersResponse.headers.entries()));
    
    if (customersResponse.ok) {
      const customersData = await customersResponse.json();
      console.log('Customers data:', customersData);
    } else {
      console.log('Customers error:', await customersResponse.text());
    }
    
  } catch (error) {
    console.error('Test error:', error);
  }
}

// Run the test
testAuth();
