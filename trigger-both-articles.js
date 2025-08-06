// Trigger both articles - the new one and the previous stuck one
// Run this in your browser console

async function triggerBothArticles() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  const userId = '543ee13b-2aee-46c0-bfde-c3ec127f6af0'; // Replace with actual user ID

  console.log('🚀 Triggering generation for both articles...');

  // First, let's find the new article ID by querying the database
  console.log('📋 Finding the new article ID...');
  
  try {
    // Test the process-queued-articles function first (this should process all articles)
    console.log('🔄 Testing process-queued-articles function...');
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

  // Wait 3 seconds, then trigger the specific stuck article
  setTimeout(async () => {
    console.log('📋 Triggering the previous stuck article...');
    
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          article_id: '1d08d9d6-47e7-45d8-823b-b2aebffa6e66', // Previous stuck article
          user_id: userId,
          force_generate: true,
          test_mode: false
        })
      });
      
      console.log('📋 Response status for stuck article:', response.status, response.statusText);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Stuck article generation triggered successfully:', data);
      } else {
        const errorText = await response.text();
        console.error('❌ Stuck article generation failed:', errorText);
      }

    } catch (error) {
      console.error('❌ Request failed for stuck article:', error);
    }
  }, 3000);

  // Wait 6 seconds, then trigger the new article (we'll need to find its ID)
  setTimeout(async () => {
    console.log('📋 Triggering the new article...');
    
    try {
      // Try to trigger generation for any recent articles
      const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          user_id: userId,
          force_generate: true,
          test_mode: false,
          // Let the function find the most recent article
          auto_find_recent: true
        })
      });
      
      console.log('📋 Response status for new article:', response.status, response.statusText);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ New article generation triggered successfully:', data);
      } else {
        const errorText = await response.text();
        console.error('❌ New article generation failed:', errorText);
      }

    } catch (error) {
      console.error('❌ Request failed for new article:', error);
    }
  }, 6000);
}

// Run the function
triggerBothArticles(); 