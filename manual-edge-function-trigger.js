// Manually trigger the Edge Function for the specific article
// Run this in your browser console

async function triggerArticleGeneration() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  console.log('🚀 Manually triggering article generation...');

  try {
    // Trigger the generate-full-article function for your specific article
    const response = await fetch(`${SUPABASE_URL}/functions/v1/generate-full-article`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({
        article_id: '1d08d9d6-47e7-45d8-823b-b2aebffa6e66', // Your stuck article ID
        user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0', // Replace with actual user ID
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
}

// Also test the process-queued-articles function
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

// Run both functions
console.log('🧪 Running manual triggers...');
triggerArticleGeneration();
setTimeout(triggerProcessQueuedArticles, 2000); // Run after 2 seconds 