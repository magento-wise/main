// Script to check existing data in the database
const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

async function checkExistingData() {
  console.log('🔍 Checking existing data in the database...');

  try {
    const headers = {
      'apikey': SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json'
    };

    // Check customers
    console.log('📊 Checking customers...');
    const customersResponse = await fetch(`${SUPABASE_URL}/rest/v1/customers?select=*&limit=5`, {
      headers
    });
    
    if (customersResponse.ok) {
      const customers = await customersResponse.json();
      console.log('✅ Customers found:', customers.length);
      customers.forEach((customer, index) => {
        console.log(`  ${index + 1}. ID: ${customer.id}, Name: ${customer.full_name}, User ID: ${customer.user_id}`);
      });
    } else {
      console.log('❌ Could not fetch customers:', customersResponse.status);
    }

    // Check article_previews
    console.log('\n📊 Checking article_previews...');
    const previewsResponse = await fetch(`${SUPABASE_URL}/rest/v1/article_previews?select=*&limit=5`, {
      headers
    });
    
    if (previewsResponse.ok) {
      const previews = await previewsResponse.json();
      console.log('✅ Article previews found:', previews.length);
      previews.forEach((preview, index) => {
        console.log(`  ${index + 1}. ID: ${preview.id}, Title: ${preview.video_title}, Status: ${preview.status}, Customer: ${preview.customer_id}`);
      });
    } else {
      console.log('❌ Could not fetch article_previews:', previewsResponse.status);
    }

    // Check articles
    console.log('\n📊 Checking articles...');
    const articlesResponse = await fetch(`${SUPABASE_URL}/rest/v1/articles?select=*&limit=5`, {
      headers
    });
    
    if (articlesResponse.ok) {
      const articles = await articlesResponse.json();
      console.log('✅ Articles found:', articles.length);
      articles.forEach((article, index) => {
        console.log(`  ${index + 1}. ID: ${article.id}, Title: ${article.title}, Stage: ${article.workflow_stage}, Status: ${article.status}`);
      });
    } else {
      console.log('❌ Could not fetch articles:', articlesResponse.status);
    }

    // Check auth.users (if accessible)
    console.log('\n📊 Checking auth.users...');
    const usersResponse = await fetch(`${SUPABASE_URL}/rest/v1/auth/users?select=*&limit=5`, {
      headers
    });
    
    if (usersResponse.ok) {
      const users = await usersResponse.json();
      console.log('✅ Users found:', users.length);
      users.forEach((user, index) => {
        console.log(`  ${index + 1}. ID: ${user.id}, Email: ${user.email}`);
      });
    } else {
      console.log('❌ Could not fetch users:', usersResponse.status);
    }

    // Summary
    console.log('\n📋 Summary:');
    console.log('  - The database appears to be empty or has RLS restrictions');
    console.log('  - This explains why the Content Pipeline tabs are empty');
    console.log('  - We need to either:');
    console.log('    1. Create test data through the app with proper authentication');
    console.log('    2. Temporarily disable RLS for testing');
    console.log('    3. Use the YouTube monitor to generate real previews');

  } catch (error) {
    console.error('❌ Error checking data:', error);
  }
}

// Run the script
checkExistingData()
  .then(() => {
    console.log('\n✅ Data check completed');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Failed:', error);
    process.exit(1);
  }); 