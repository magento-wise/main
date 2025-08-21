// Test Supabase connection and diagnose CORS issues
const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

async function testSupabaseConnection() {
  console.log('🔍 Testing Supabase connection...');
  
  try {
    // Test basic connection
    const response = await fetch(`${SUPABASE_URL}/rest/v1/`, {
      headers: {
        'apikey': SUPABASE_PUBLISHABLE_KEY,
        'Authorization': `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Supabase connection test response:', response.status, response.statusText);
    
    if (response.ok) {
      console.log('✅ Supabase connection successful');
    } else {
      console.log('❌ Supabase connection failed:', response.status, response.statusText);
    }
    
  } catch (error) {
    console.error('❌ Supabase connection error:', error);
  }
}

async function testArticlePreviewsQuery() {
  console.log('🔍 Testing article_previews query...');
  
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/article_previews?select=*&limit=5`, {
      headers: {
        'apikey': SUPABASE_PUBLISHABLE_KEY,
        'Authorization': `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Article previews query response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Article previews data:', data);
      console.log('📊 Total previews found:', data.length);
      
      // Count by status
      const statusCounts = data.reduce((acc, preview) => {
        acc[preview.status] = (acc[preview.status] || 0) + 1;
        return acc;
      }, {});
      console.log('📊 Preview status counts:', statusCounts);
      
    } else {
      console.log('❌ Article previews query failed:', response.status, response.statusText);
    }
    
  } catch (error) {
    console.error('❌ Article previews query error:', error);
  }
}

async function testArticlesQuery() {
  console.log('🔍 Testing articles query...');
  
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/articles?select=*&limit=5`, {
      headers: {
        'apikey': SUPABASE_PUBLISHABLE_KEY,
        'Authorization': `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Articles query response:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Articles data:', data);
      console.log('📊 Total articles found:', data.length);
      
      // Count by workflow_stage
      const stageCounts = data.reduce((acc, article) => {
        acc[article.workflow_stage] = (acc[article.workflow_stage] || 0) + 1;
        return acc;
      }, {});
      console.log('📊 Article workflow stage counts:', stageCounts);
      
    } else {
      console.log('❌ Articles query failed:', response.status, response.statusText);
    }
    
  } catch (error) {
    console.error('❌ Articles query error:', error);
  }
}

// Run tests
console.log('🚀 Starting Supabase connection tests...');
testSupabaseConnection()
  .then(() => testArticlePreviewsQuery())
  .then(() => testArticlesQuery())
  .then(() => console.log('✅ All tests completed'))
  .catch(error => console.error('❌ Test error:', error)); 