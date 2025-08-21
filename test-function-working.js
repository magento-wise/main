// Test script to verify the get_processing_events_by_user_id function works
// Run this in the browser console

async function testProcessingEventsFunction() {
  try {
    console.log('🔧 Testing get_processing_events_by_user_id function...');
    
    // Get the current user ID from the auth context
    const currentUser = window.supabase?.auth?.getUser?.() || 
                       window.supabase?.auth?.user || 
                       { id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0' }; // fallback
    
    const userId = currentUser?.id || '543ee13b-2aee-46c0-bfde-c3ec127f6af0';
    console.log('👤 Testing with user ID:', userId);
    
    // Test the function using RPC call
    const { data, error } = await window.supabase.rpc('get_processing_events_by_user_id', {
      p_user_id: userId
    });
    
    if (error) {
      console.error('❌ Function test failed:', error);
      return { success: false, error: error.message };
    }
    
    console.log('✅ Function test successful:', data);
    return { success: true, data: data };
    
  } catch (error) {
    console.error('❌ Function test failed:', error);
    return { success: false, error: error.message };
  }
}

async function testDirectQuery() {
  try {
    console.log('🔧 Testing direct processing_events query...');
    
    // Get the current user ID
    const currentUser = window.supabase?.auth?.getUser?.() || 
                       window.supabase?.auth?.user || 
                       { id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0' };
    
    const userId = currentUser?.id || '543ee13b-2aee-46c0-bfde-c3ec127f6af0';
    
    // Test direct query to processing_events table
    const { data, error } = await window.supabase
      .from('processing_events')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (error) {
      console.error('❌ Direct query test failed:', error);
      return { success: false, error: error.message };
    }
    
    console.log('✅ Direct query test successful:', data);
    return { success: true, data: data };
    
  } catch (error) {
    console.error('❌ Direct query test failed:', error);
    return { success: false, error: error.message };
  }
}

async function runAllTests() {
  console.log('🚀 Running all tests...');
  
  // Test 1: Function call
  console.log('\n📋 Test 1: Function call');
  const functionResult = await testProcessingEventsFunction();
  
  // Test 2: Direct query
  console.log('\n📋 Test 2: Direct query');
  const queryResult = await testDirectQuery();
  
  // Summary
  console.log('\n📊 Test Summary:');
  console.log('Function test:', functionResult.success ? '✅ PASS' : '❌ FAIL');
  console.log('Direct query test:', queryResult.success ? '✅ PASS' : '❌ FAIL');
  
  if (functionResult.success && queryResult.success) {
    console.log('\n🎉 All tests passed! The function is working correctly.');
  } else {
    console.log('\n⚠️ Some tests failed. Check the errors above.');
  }
  
  return {
    functionTest: functionResult,
    queryTest: queryResult
  };
}

// Run the tests
runAllTests(); 