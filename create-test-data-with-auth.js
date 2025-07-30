// Script to create test data with authentication
const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

async function createTestDataWithAuth() {
  console.log('🚀 Creating test data with authentication...');

  try {
    // First, let's try to sign in with a test user
    const signInResponse = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'testpassword123'
      })
    });

    let accessToken = null;
    if (signInResponse.ok) {
      const authData = await signInResponse.json();
      accessToken = authData.access_token;
      console.log('✅ Signed in successfully');
    } else {
      console.log('⚠️ Could not sign in, trying without auth...');
    }

    // Try to create data with or without auth
    const headers = {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': accessToken ? `Bearer ${accessToken}` : `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json'
    };

    // Check if we can read customers
    const customersResponse = await fetch(`${SUPABASE_URL}/rest/v1/customers?select=id,user_id&limit=1`, {
      headers
    });

    console.log('📊 Customers response status:', customersResponse.status);
    
    if (customersResponse.ok) {
      const customers = await customersResponse.json();
      console.log('📊 Existing customers:', customers.length);
      
      if (customers.length > 0) {
        console.log('✅ Found existing customer:', customers[0].id);
        return {
          success: true,
          message: 'Found existing customer',
          customer_id: customers[0].id
        };
      }
    }

    // Try to create a simple test preview
    const testPreview = {
      video_id: 'test_video_1',
      video_title: 'Test Video 1 - Content Pipeline Test',
      suggested_title: 'How to Test Content Pipeline',
      summary: 'This is a test preview for testing the Content Pipeline tabs.',
      strategic_fit: 'High',
      strategic_value: 'Medium',
      channel_name: 'Test Channel',
      video_duration: 'PT10M30S',
      video_url: 'https://www.youtube.com/watch?v=test_video_1',
      status: 'pending',
      user_id: '00000000-0000-0000-0000-000000000000', // Placeholder
      customer_id: '00000000-0000-0000-0000-000000000000' // Placeholder
    };

    console.log('📝 Trying to create test preview...');
    const previewResponse = await fetch(`${SUPABASE_URL}/rest/v1/article_previews`, {
      method: 'POST',
      headers,
      body: JSON.stringify(testPreview)
    });

    console.log('📊 Preview creation status:', previewResponse.status);
    
    if (previewResponse.ok) {
      const createdPreview = await previewResponse.json();
      console.log('✅ Created preview:', createdPreview);
      return {
        success: true,
        message: 'Created test preview',
        preview: createdPreview
      };
    } else {
      const errorText = await previewResponse.text();
      console.log('❌ Preview creation failed:', errorText);
      
      // Try to get more info about the error
      const errorResponse = await fetch(`${SUPABASE_URL}/rest/v1/article_previews?select=*&limit=1`, {
        headers
      });
      
      console.log('📊 Preview read status:', errorResponse.status);
      if (errorResponse.ok) {
        const existingPreviews = await errorResponse.json();
        console.log('📊 Existing previews:', existingPreviews.length);
        return {
          success: true,
          message: 'Found existing previews',
          previews_count: existingPreviews.length
        };
      }
    }

    return {
      success: false,
      message: 'Could not create or read data'
    };

  } catch (error) {
    console.error('❌ Error:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Run the script
createTestDataWithAuth()
  .then(result => {
    console.log('🎉 Result:', result);
    process.exit(result.success ? 0 : 1);
  })
  .catch(error => {
    console.error('❌ Failed:', error);
    process.exit(1);
  }); 