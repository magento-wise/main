// Manually trigger Edge Functions for all stuck articles
// Run this in your browser console

async function triggerAllStuckArticles() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  // List of stuck article IDs
  const stuckArticles = [
    'f6973170-7339-43b8-8147-ecb34715f6c3',
    '203a645b-9ee3-453a-ab07-c7aa66fd43af',
    '897f1050-ae56-400d-9e46-86637b14a1ba',
    '42f58167-2f68-4a3f-891d-5cfdcf48df68',
    '28848d72-61e5-4aae-9bae-9cbe193154b9',
    '24525cf0-5c4c-4d97-83d7-76181e5c26a2',
    'd23c957d-f47a-4e51-b6e1-d26b56bf2b1c',
    '21251e2a-0998-4492-9b36-cefe45789cde',
    'ab2d860e-c2ac-4015-b2b7-d01bc36ff00c',
    'ca502d4a-2be5-4e08-95ff-fc3a6f866529',
    '1d08d9d6-47e7-45d8-823b-b2aebffa6e66' // Your specific article
  ];

  console.log('🚀 Triggering generation for all stuck articles...');

  for (let i = 0; i < stuckArticles.length; i++) {
    const articleId = stuckArticles[i];
    console.log(`📋 Processing article ${i + 1}/${stuckArticles.length}: ${articleId}`);

    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          article_id: articleId,
          user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0', // Replace with actual user ID
          force_generate: true,
          test_mode: false
        })
      });
      
      console.log(`📋 Response for article ${articleId}:`, response.status, response.statusText);
      
      if (response.ok) {
        const data = await response.json();
        console.log(`✅ Article ${articleId} triggered successfully:`, data);
      } else {
        const errorText = await response.text();
        console.error(`❌ Article ${articleId} failed:`, errorText);
      }

      // Wait 1 second between requests to avoid overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error) {
      console.error(`❌ Request failed for article ${articleId}:`, error);
    }
  }

  console.log('✅ Finished processing all stuck articles');
}

// Also trigger the process-queued-articles function
async function triggerProcessQueuedArticles() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🔄 Triggering process-queued-articles function...');

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/process-queued-articles`, {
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
    
    console.log('📋 Process response status:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Process function executed successfully:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ Process function failed:', errorText);
    }

  } catch (error) {
    console.error('❌ Process request failed:', error);
  }
}

// Run the functions
console.log('🧪 Starting comprehensive article generation trigger...');
triggerAllStuckArticles();
setTimeout(triggerProcessQueuedArticles, 15000); // Run after 15 seconds 