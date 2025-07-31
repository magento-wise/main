import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testDatabase() {
  try {
    console.log('🔍 Testing database tables...');
    
    // Test customers table
    console.log('\n📋 Testing customers table...');
    const { data: customers, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .limit(5);
    
    if (customerError) {
      console.error('❌ Error fetching customers:', customerError);
    } else {
      console.log(`✅ Found ${customers?.length || 0} customers`);
      if (customers && customers.length > 0) {
        console.log('First customer:', customers[0]);
      }
    }
    
    // Test youtube_channels table
    console.log('\n📺 Testing youtube_channels table...');
    const { data: channels, error: channelError } = await supabase
      .from('youtube_channels')
      .select('*')
      .limit(5);
    
    if (channelError) {
      console.error('❌ Error fetching channels:', channelError);
    } else {
      console.log(`✅ Found ${channels?.length || 0} channels`);
      if (channels && channels.length > 0) {
        console.log('First channel:', channels[0]);
      }
    }
    
    // Test article_previews table
    console.log('\n📄 Testing article_previews table...');
    const { data: previews, error: previewError } = await supabase
      .from('article_previews')
      .select('*')
      .limit(5);
    
    if (previewError) {
      console.error('❌ Error fetching previews:', previewError);
    } else {
      console.log(`✅ Found ${previews?.length || 0} previews`);
      if (previews && previews.length > 0) {
        console.log('First preview:', previews[0]);
      }
    }
    
    // Test with a specific user email if we have customers
    if (customers && customers.length > 0) {
      const testCustomer = customers[0];
      console.log('\n🧪 Testing YouTube monitor with first customer...');
      console.log(`Customer ID: ${testCustomer.id}`);
      console.log(`User ID: ${testCustomer.user_id}`);
      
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

testDatabase(); 