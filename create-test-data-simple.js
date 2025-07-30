// Simple script to create test data for Content Pipeline
const SUPABASE_URL = "https://kwouztrxlpqynyzsxutq.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

async function createTestData() {
  console.log('🚀 Creating test data for Content Pipeline...');

  try {
    // First, check if we have any customers
    const customersResponse = await fetch(`${SUPABASE_URL}/rest/v1/customers?select=id,user_id&limit=1`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    if (!customersResponse.ok) {
      throw new Error(`Failed to fetch customers: ${customersResponse.status}`);
    }

    const customers = await customersResponse.json();
    console.log('📊 Existing customers:', customers.length);

    let customerId, userId;

    if (customers.length > 0) {
      customerId = customers[0].id;
      userId = customers[0].user_id;
      console.log('✅ Using existing customer:', customerId);
    } else {
      // Create a test customer
      const newCustomer = {
        full_name: 'Test Customer',
        email: 'test@example.com',
        user_id: crypto.randomUUID()
      };

      const createCustomerResponse = await fetch(`${SUPABASE_URL}/rest/v1/customers`, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newCustomer)
      });

      if (!createCustomerResponse.ok) {
        throw new Error(`Failed to create customer: ${createCustomerResponse.status}`);
      }

      const createdCustomer = await createCustomerResponse.json();
      customerId = createdCustomer.id;
      userId = createdCustomer.user_id;
      console.log('✅ Created new customer:', customerId);
    }

    // Create test article previews
    const testPreviews = [];
    for (let i = 1; i <= 5; i++) {
      testPreviews.push({
        video_id: `test_video_${i}`,
        video_title: `Test Video ${i} - Content Pipeline Test`,
        suggested_title: `How to Test Content Pipeline ${i}`,
        summary: `This is test preview ${i} for testing the Content Pipeline tabs. This should appear in the New Suggestions tab.`,
        strategic_fit: ['High', 'Medium', 'Low'][i % 3],
        strategic_value: ['High', 'Medium', 'Low'][(i + 1) % 3],
        channel_name: `Test Channel ${i}`,
        video_duration: `PT${10 + (i % 10)}M${30 + (i % 30)}S`,
        video_url: `https://www.youtube.com/watch?v=test_video_${i}`,
        status: 'pending',
        user_id: userId,
        customer_id: customerId
      });
    }

    console.log('📝 Creating test previews...');
    const previewsResponse = await fetch(`${SUPABASE_URL}/rest/v1/article_previews`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testPreviews)
    });

    if (!previewsResponse.ok) {
      const errorText = await previewsResponse.text();
      throw new Error(`Failed to create previews: ${previewsResponse.status} - ${errorText}`);
    }

    const createdPreviews = await previewsResponse.json();
    console.log('✅ Created previews:', createdPreviews.length);

    // Create test articles for different stages
    const testArticles = [
      {
        customer_id: customerId,
        title: 'Test Article 1 - Queued for Generation',
        content: 'This is a test article in queued_for_generation stage.',
        workflow_stage: 'queued_for_generation',
        status: 'pending'
      },
      {
        customer_id: customerId,
        title: 'Test Article 2 - Awaiting Final Approval',
        content: 'This is a test article in awaiting_final_approval stage.',
        workflow_stage: 'awaiting_final_approval',
        status: 'pending'
      },
      {
        customer_id: customerId,
        title: 'Test Article 3 - Queued for Publishing',
        content: 'This is a test article in queued_for_publishing stage.',
        workflow_stage: 'queued_for_publishing',
        status: 'pending'
      },
      {
        customer_id: customerId,
        title: 'Test Article 4 - Published',
        content: 'This is a test article in published stage.',
        workflow_stage: 'published',
        status: 'published'
      }
    ];

    console.log('📝 Creating test articles...');
    const articlesResponse = await fetch(`${SUPABASE_URL}/rest/v1/articles`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testArticles)
    });

    if (!articlesResponse.ok) {
      const errorText = await articlesResponse.text();
      throw new Error(`Failed to create articles: ${articlesResponse.status} - ${errorText}`);
    }

    const createdArticles = await articlesResponse.json();
    console.log('✅ Created articles:', createdArticles.length);

    // Get final counts
    const previewCountsResponse = await fetch(`${SUPABASE_URL}/rest/v1/article_previews?select=status&customer_id=eq.${customerId}`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    const articleCountsResponse = await fetch(`${SUPABASE_URL}/rest/v1/articles?select=workflow_stage&customer_id=eq.${customerId}`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    const previewCounts = await previewCountsResponse.json();
    const articleCounts = await articleCountsResponse.json();

    const statusCounts = previewCounts.reduce((acc, preview) => {
      acc[preview.status] = (acc[preview.status] || 0) + 1;
      return acc;
    }, {});

    const stageCounts = articleCounts.reduce((acc, article) => {
      acc[article.workflow_stage] = (acc[article.workflow_stage] || 0) + 1;
      return acc;
    }, {});

    console.log('🎉 Test data creation completed!');
    console.log('📊 Results:');
    console.log('  - Customer ID:', customerId);
    console.log('  - Previews created:', createdPreviews.length);
    console.log('  - Articles created:', createdArticles.length);
    console.log('  - Preview status counts:', statusCounts);
    console.log('  - Article stage counts:', stageCounts);

    return {
      success: true,
      customer_id: customerId,
      previews_created: createdPreviews.length,
      articles_created: createdArticles.length,
      preview_status_counts: statusCounts,
      article_stage_counts: stageCounts
    };

  } catch (error) {
    console.error('❌ Error creating test data:', error);
    throw error;
  }
}

// Run the script
createTestData()
  .then(result => {
    console.log('✅ Success:', result);
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Failed:', error);
    process.exit(1);
  }); 