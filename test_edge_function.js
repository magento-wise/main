// Test script to check if the process-historical-videos Edge Function is working
const testEdgeFunction = async () => {
  const SUPABASE_URL = 'https://kwouztrxlpqynyzsxutq.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY';

  try {
    console.log('🧪 Testing Edge Function accessibility...');
    
    const response = await fetch(`${SUPABASE_URL}/functions/v1/process-historical-videos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        channel_id: 'TEST_CHANNEL_ID',
        customer_id: 'TEST_CUSTOMER_ID',
        time_range_days: 90,
        channel_name: 'Test Channel',
        batch_mode: false,
        max_videos_per_batch: 1,
        user_id: 'TEST_USER_ID'
      })
    });

    console.log('📊 Response status:', response.status);
    console.log('📊 Response headers:', Object.fromEntries(response.headers.entries()));

    const responseText = await response.text();
    console.log('📊 Response body:', responseText);

    if (response.ok) {
      console.log('✅ Edge Function is accessible');
    } else {
      console.log('❌ Edge Function returned error status:', response.status);
    }

  } catch (error) {
    console.error('❌ Error testing Edge Function:', error);
  }
};

// Run the test
testEdgeFunction(); 