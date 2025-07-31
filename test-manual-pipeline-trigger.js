// Test script to debug manual-pipeline-trigger function
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function testManualPipelineTrigger() {
  try {
    console.log('🧪 Testing manual-pipeline-trigger function...');

    // First, let's check if there are any pending previews
    const { data: pendingPreviews, error: previewsError } = await supabase
      .from('article_previews')
      .select('*')
      .eq('status', 'pending')
      .limit(5);

    if (previewsError) {
      console.error('❌ Error fetching pending previews:', previewsError);
      return;
    }

    console.log(`📋 Found ${pendingPreviews?.length || 0} pending previews`);

    if (!pendingPreviews || pendingPreviews.length === 0) {
      console.log('⚠️ No pending previews found to test with');
      return;
    }

    // Get customer ID for testing
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, user_id')
      .limit(1)
      .single();

    if (customerError) {
      console.error('❌ Error fetching customer:', customerError);
      return;
    }

    console.log('✅ Customer found:', customer);

    // Test the manual-pipeline-trigger function
    console.log('🔄 Invoking manual-pipeline-trigger function...');
    
    const { data, error } = await supabase.functions.invoke('manual-pipeline-trigger', {
      body: {
        stage: 'new_suggestions',
        user_id: customer.user_id,
        customer_id: customer.id,
        items: pendingPreviews.slice(0, 1) // Test with just one preview
      }
    });

    if (error) {
      console.error('❌ Function invocation error:', error);
      console.error('❌ Error details:', JSON.stringify(error, null, 2));
    } else {
      console.log('✅ Function invocation successful:', data);
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testManualPipelineTrigger(); 