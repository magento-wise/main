// Trigger all 15 specific stuck articles
// Run this in your browser console

async function triggerAllSpecificArticles() {
  const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

  // All 15 stuck article IDs
  const stuckArticleIds = [
    'f6973170-7339-43b8-8147-ecb34715f6c3',
    '98ece9dc-f6ba-4427-b987-54e09b1c1cfd',
    '203a645b-9ee3-453a-ab07-c7aa66fd43af',
    '21251e2a-0998-4492-9b36-cefe45789cde',
    '897f1050-ae56-400d-9e46-86637b14a1ba',
    '28848d72-61e5-4aae-9bae-9cbe193154b9',
    '42f58167-2f68-4a3f-891d-5cfdcf48df68',
    '24525cf0-5c4c-4d97-83d7-76181e5c26a2',
    'd23c957d-f47a-4e51-b6e1-d26b56bf2b1c',
    'ab2d860e-c2ac-4015-b2b7-d01bc36ff00c',
    'ca502d4a-2be5-4e08-95ff-fc3a6f866529',
    '1d08d9d6-47e7-45d8-823b-b2aebffa6e66',
    'd6747f30-eecf-4ef5-b72d-be965127a459',
    '30529b37-411a-4ce6-b129-6ccd2e9ba058',
    '6eec77c8-7926-4ba5-9584-b50e507f15c6',
    'b1cbb6d0-59a6-4a2a-95d8-add6bfba0628'
  ];

  console.log('🚀 Triggering all 15 stuck articles...');
  console.log('📋 Total articles to process:', stuckArticleIds.length);

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < stuckArticleIds.length; i++) {
    const articleId = stuckArticleIds[i];
    console.log(`📋 Processing article ${i + 1}/${stuckArticleIds.length}: ${articleId}`);

    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/trigger_article_generation_directly`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'apikey': SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          p_article_id: articleId
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log(`✅ Article ${i + 1} successful:`, data);
        successCount++;
      } else {
        const errorText = await response.text();
        console.error(`❌ Article ${i + 1} failed:`, errorText);
        errorCount++;
      }

      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 500));

    } catch (error) {
      console.error(`❌ Article ${i + 1} error:`, error);
      errorCount++;
    }
  }

  console.log('🎉 Processing completed!');
  console.log(`✅ Successful: ${successCount}`);
  console.log(`❌ Failed: ${errorCount}`);
  console.log(`📊 Total processed: ${successCount + errorCount}`);
}

// Run the function
triggerAllSpecificArticles(); 