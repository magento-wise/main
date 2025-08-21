// Trigger both specific articles with their exact IDs
// Run this in your browser console

async function triggerSpecificBothArticles() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  const userId = '543ee13b-2aee-46c0-bfde-c3ec127f6af0'; // Replace with actual user ID

  // Both article IDs
  const article1Id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'; // Previous stuck article
  const article2Id = '30529b37-411a-4ce6-b129-6ccd2e9ba058'; // New article

  console.log('🚀 Triggering generation for both specific articles...');
  console.log('📋 Article 1 (Previous):', article1Id);
  console.log('📋 Article 2 (New):', article2Id);

  // Trigger the first article (previous stuck one)
  console.log('📋 Triggering Article 1...');
  try {
    const response1 = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({
        article_id: article1Id,
        user_id: userId,
        force_generate: true,
        test_mode: false
      })
    });
    
    console.log('📋 Response for Article 1:', response1.status, response1.statusText);
    
    if (response1.ok) {
      const data1 = await response1.json();
      console.log('✅ Article 1 triggered successfully:', data1);
    } else {
      const errorText1 = await response1.text();
      console.error('❌ Article 1 failed:', errorText1);
    }

  } catch (error) {
    console.error('❌ Request failed for Article 1:', error);
  }

  // Wait 3 seconds, then trigger the second article
  setTimeout(async () => {
    console.log('📋 Triggering Article 2...');
    try {
      const response2 = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          article_id: article2Id,
          user_id: userId,
          force_generate: true,
          test_mode: false
        })
      });
      
      console.log('📋 Response for Article 2:', response2.status, response2.statusText);
      
      if (response2.ok) {
        const data2 = await response2.json();
        console.log('✅ Article 2 triggered successfully:', data2);
      } else {
        const errorText2 = await response2.text();
        console.error('❌ Article 2 failed:', errorText2);
      }

    } catch (error) {
      console.error('❌ Request failed for Article 2:', error);
    }
  }, 3000);

  // Wait 6 seconds, then try the process-queued-articles function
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
  }, 6000);
}

// Run the function
triggerSpecificBothArticles(); 