// Debug script to test approval function and identify errors
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugApprovalError() {
  console.log('🔍 Starting approval function debug...');
  
  try {
    // 1. First, let's check if the function exists
    console.log('📋 Checking if approve_preview_unified function exists...');
    
    const { data: functionCheck, error: functionError } = await supabase.rpc('approve_preview_unified', {
      p_preview_id: '00000000-0000-0000-0000-000000000000',
      p_user_id: '00000000-0000-0000-0000-000000000000',
      p_source: 'debug_test',
      p_session_id: null,
      p_force_regenerate: false,
      p_priority: 'normal'
    });
    
    console.log('📋 Function call result:', { data: functionCheck, error: functionError });
    
    if (functionError) {
      console.error('❌ Function call failed:', functionError);
      
      // 2. Let's check what functions are available
      console.log('📋 Checking available functions...');
      
      const { data: functions, error: functionsError } = await supabase
        .from('information_schema.routines')
        .select('routine_name, routine_type')
        .eq('routine_schema', 'public')
        .like('routine_name', '%approve%');
      
      console.log('📋 Available approval functions:', functions);
      
      // 3. Let's check the current function signature
      console.log('📋 Checking function signature...');
      
      const { data: signature, error: signatureError } = await supabase
        .from('information_schema.parameters')
        .select('parameter_name, data_type, parameter_default')
        .eq('specific_schema', 'public')
        .eq('specific_name', 'approve_preview_unified')
        .order('ordinal_position');
      
      console.log('📋 Function signature:', signature);
      
    } else {
      console.log('✅ Function exists and can be called');
    }
    
    // 4. Let's check if there are any pending previews
    console.log('📋 Checking for pending previews...');
    
    const { data: previews, error: previewsError } = await supabase
      .from('article_previews')
      .select('id, suggested_title, status, user_id')
      .eq('status', 'pending')
      .limit(5);
    
    console.log('📋 Pending previews:', previews);
    
    if (previews && previews.length > 0) {
      console.log('📋 Testing with real preview ID...');
      
      const testPreview = previews[0];
      console.log('📋 Using preview:', testPreview);
      
      const { data: testResult, error: testError } = await supabase.rpc('approve_preview_unified', {
        p_preview_id: testPreview.id,
        p_user_id: testPreview.user_id,
        p_source: 'debug_test',
        p_session_id: null,
        p_force_regenerate: false,
        p_priority: 'normal'
      });
      
      console.log('📋 Test approval result:', { data: testResult, error: testError });
    }
    
  } catch (error) {
    console.error('❌ Debug script error:', error);
  }
}

// Run the debug
debugApprovalError(); 