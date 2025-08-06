// Trigger just the specific article
// Run this in your browser console

async function triggerSpecificArticle() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  const articleId = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'; // Your specific article
  const userId = '543ee13b-2aee-46c0-bfde-c3ec127f6af0'; // Replace with actual user ID

  console.log('🚀 Triggering generation for your specific article...');
  console.log('📋 Article ID:', articleId);

  try {
    // Test 1: Try the generate-full-article function
    console.log('📋 Testing generate-full-article function...');
    const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({
        article_id: articleId,
        user_id: userId,
        force_generate: true,
        test_mode: false
      })
    });
    
    console.log('📋 Response status:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Article generation triggered successfully:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Article generation failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Request failed:', error);
  }

  // Test 2: Try the process-queued-articles function
  setTimeout(async () => {
    console.log('🔄 Testing process-queued-articles function...');
    
    try {
      const processResponse = await fetch(`${SUPABASE_URL}/functions/v1/process-queued-articles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          force_process: true,
          test_mode: false
        })
      });
      
      console.log('📋 Process response status:', processResponse.status, processResponse.statusText);
      
      if (processResponse.ok) {
        const processData = await processResponse.json();
        console.log('✅ Process function executed successfully:', processData);
      } else {
        const errorText = await processResponse.text();
        console.error('❌ Process function failed:', errorText);
      }

    } catch (error) {
      console.error('❌ Process request failed:', error);
    }
  }, 3000); // Wait 3 seconds
}

// Run the function
triggerSpecificArticle(); 