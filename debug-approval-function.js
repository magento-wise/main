// Debug script to check the approval function
// Run this in your browser console to debug the issue

async function debugApprovalFunction() {
  console.log('🔍 Debugging approval function...');
  
  try {
    // Import supabase client
    const { supabase } = await import('./src/integrations/supabase/client');
    
    // Test 1: Check if function exists by calling it with invalid params
    console.log('📋 Test 1: Checking function signature...');
    
    const testResult = await supabase.rpc('approve_preview_unified', {
      p_preview_id: '00000000-0000-0000-0000-000000000000',
      p_source: 'debug_test',
      p_session_id: 'debug_session'
    });
    
    console.log('Function call result:', testResult);
    
    if (testResult.error) {
      console.log('Error details:', testResult.error);
      
      // Check if it's a function not found error
      if (testResult.error.code === 'PGRST202') {
        console.log('❌ Function signature mismatch or function not found');
        console.log('Hint:', testResult.error.hint);
      }
    }
    
    // Test 2: Try to list available functions
    console.log('📋 Test 2: Checking available functions...');
    
    const functionsResult = await supabase
      .from('information_schema.routines')
      .select('routine_name, routine_definition')
      .ilike('routine_name', '%approve%');
    
    console.log('Available approval functions:', functionsResult);
    
  } catch (error) {
    console.error('❌ Debug failed:', error);
  }
}

// Run the debug
debugApprovalFunction();