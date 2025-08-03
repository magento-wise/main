import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function findUserName() {
  const targetUserId = '65517b9b-945c-4a94-8f99-e6bc2f57f511';
  
  try {
    console.log(`🔍 Looking for user name for user ID: ${targetUserId}`);
    
    // Check database status first
    console.log('\n📊 Checking database status...');
    
    // Check customers table
    const { count: customersCount, error: customersCountError } = await supabase
      .from('customers')
      .select('*', { count: 'exact', head: true });
      
    if (customersCountError) {
      console.error('❌ Error counting customers:', customersCountError);
    } else {
      console.log(`📊 Total customers in database: ${customersCount}`);
    }
    
    // Check article_previews table
    const { count: previewsCount, error: previewsCountError } = await supabase
      .from('article_previews')
      .select('*', { count: 'exact', head: true });
      
    if (previewsCountError) {
      console.error('❌ Error counting article_previews:', previewsCountError);
    } else {
      console.log(`📊 Total article_previews in database: ${previewsCount}`);
    }
    
    // Check articles table
    const { count: articlesCount, error: articlesCountError } = await supabase
      .from('articles')
      .select('*', { count: 'exact', head: true });
      
    if (articlesCountError) {
      console.error('❌ Error counting articles:', articlesCountError);
    } else {
      console.log(`📊 Total articles in database: ${articlesCount}`);
    }
    
    // If database has data, let's see what users exist
    if (customersCount > 0) {
      console.log('\n📊 Sample customers in database:');
      const { data: allCustomers, error: allCustomersError } = await supabase
        .from('customers')
        .select('id, user_id, email, full_name')
        .limit(10);
        
      if (allCustomersError) {
        console.error('❌ Error fetching all customers:', allCustomersError);
      } else if (allCustomers && allCustomers.length > 0) {
        allCustomers.forEach((cust, index) => {
          console.log(`${index + 1}. ${cust.full_name} (${cust.email}) - User ID: ${cust.user_id}`);
        });
      }
    }
    
    // Check if the specific user ID exists in any table
    console.log('\n🔍 Checking if user ID exists in any table...');
    
    // Check in customers
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, user_id, email, full_name, company')
      .eq('user_id', targetUserId);

    if (customerError) {
      console.error('❌ Error checking customers:', customerError);
    } else if (customer && customer.length > 0) {
      console.log('✅ Found in customers table:', customer[0]);
    } else {
      console.log('❌ Not found in customers table');
    }
    
    // Check in article_previews
    const { data: previews, error: previewsError } = await supabase
      .from('article_previews')
      .select('id, user_id, suggested_title')
      .eq('user_id', targetUserId)
      .limit(5);

    if (previewsError) {
      console.error('❌ Error checking article_previews:', previewsError);
    } else if (previews && previews.length > 0) {
      console.log(`✅ Found ${previews.length} records in article_previews table`);
      previews.forEach((preview, index) => {
        console.log(`  ${index + 1}. "${preview.suggested_title}"`);
      });
    } else {
      console.log('❌ Not found in article_previews table');
    }
    
    // Check in articles (would need customer_id lookup)
    if (customer && customer.length > 0) {
      const { data: articles, error: articlesError } = await supabase
        .from('articles')
        .select('id, title, customer_id')
        .eq('customer_id', customer[0].id)
        .limit(5);

      if (articlesError) {
        console.error('❌ Error checking articles:', articlesError);
      } else if (articles && articles.length > 0) {
        console.log(`✅ Found ${articles.length} records in articles table`);
        articles.forEach((article, index) => {
          console.log(`  ${index + 1}. "${article.title}"`);
        });
      } else {
        console.log('❌ Not found in articles table');
      }
    }

  } catch (error) {
    console.error('❌ Function error:', error);
  }
}

findUserName(); 