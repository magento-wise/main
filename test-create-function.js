// Test script to create the missing function
async function createMissingFunction() {
  try {
    console.log('🔧 Calling create-missing-function...');
    
    const response = await fetch('https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/create-missing-function', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({})
    });

    const result = await response.json();
    console.log('✅ Function creation result:', result);
    
    if (result.success) {
      console.log('🎉 Function created successfully!');
    } else {
      console.error('❌ Function creation failed:', result.error);
    }
    
    return result;
  } catch (error) {
    console.error('❌ Error calling function:', error);
    return { success: false, error: error.message };
  }
}

// Run the function creation
createMissingFunction(); 