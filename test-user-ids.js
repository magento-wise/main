import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testUserIds() {
  try {
    console.log('🔍 Testing user and customer IDs...');
    
    // Get all customers
    const { data: customers, error: customerError } = await supabase
      .from('customers')
      .select('id, user_id, email')
      .limit(5);
    
    if (customerError) {
      console.error('❌ Error fetching customers:', customerError);
      return;
    }
    
    console.log('📋 Customers found:');
    customers.forEach(customer => {
      console.log(`- Customer ID: ${customer.id}`);
      console.log(`  User ID: ${customer.user_id}`);
      console.log(`  Email: ${customer.email}`);
      console.log('');
    });
    
    // Skip user listing since we don't have admin access
    console.log('👥 Skipping user listing (no admin access)');
    
    // Test with first customer
    if (customers.length > 0) {
      const testCustomer = customers[0];
      console.log('🧪 Testing with first customer:');
      console.log(`Customer ID: ${testCustomer.id}`);
      console.log(`User ID: ${testCustomer.user_id}`);
      
      // Test the YouTube monitor function
      const response = await fetch(`${supabaseUrl}/functions/v1/youtube-monitor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`
        },
        body: JSON.stringify({
          customerId: testCustomer.id,
          userId: testCustomer.user_id,
          previewMode: true,
          manual: true,
          test: true
        })
      });
      
      const result = await response.json();
      console.log('📡 YouTube Monitor Test Response:');
      console.log(JSON.stringify(result, null, 2));
    }
    
  } catch (error) {
    console.error('❌ Error in test:', error);
  }
}

testUserIds(); 