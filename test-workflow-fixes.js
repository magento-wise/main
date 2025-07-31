// Test Script for YouTube-to-Article Workflow Fixes
// Run this in your browser console after the fixes are deployed

console.log('🧪 Testing YouTube-to-Article Workflow Fixes');
console.log('==============================================');

// Test 1: Check if API keys are accessible from platform_api_keys
async function testApiKeyAccess() {
  console.log('\n🔍 TEST 1: API Key Access from platform_api_keys');
  
  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.log('❌ No authenticated user found');
      return;
    }
    
    console.log('👤 Testing with user:', user.id.substring(0, 8));
    
    // Test OpenAI key access
    const { data: openaiKeys, error: openaiError } = await supabase
      .from('platform_api_keys')
      .select('api_key, status')
      .eq('provider', 'openai')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1);
    
    console.log('🤖 OpenAI Key Test:', {
      found: openaiKeys?.length > 0,
      keyPreview: openaiKeys?.[0]?.api_key?.substring(0, 10) + '...',
      error: openaiError
    });
    
    // Test Claude key access
    const { data: claudeKeys, error: claudeError } = await supabase
      .from('platform_api_keys')
      .select('api_key, status')
      .eq('provider', 'anthropic')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1);
    
    console.log('🧠 Claude Key Test:', {
      found: claudeKeys?.length > 0,
      keyPreview: claudeKeys?.[0]?.api_key?.substring(0, 15) + '...',
      error: claudeError
    });
    
    // Test YouTube key access
    const { data: youtubeKeys, error: youtubeError } = await supabase
      .from('platform_api_keys')
      .select('api_key, status')
      .eq('provider', 'youtube')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1);
    
    console.log('📺 YouTube Key Test:', {
      found: youtubeKeys?.length > 0,
      keyPreview: youtubeKeys?.[0]?.api_key?.substring(0, 10) + '...',
      error: youtubeError
    });
    
    return {
      hasOpenAI: openaiKeys?.length > 0,
      hasClaude: claudeKeys?.length > 0,
      hasYouTube: youtubeKeys?.length > 0
    };
    
  } catch (error) {
    console.error('❌ Error in API key test:', error);
    return null;
  }
}

// Test 2: Test YouTube Monitor Function
async function testYouTubeMonitor() {
  console.log('\n🔍 TEST 2: YouTube Monitor Function');
  
  try {
    // Get a test channel
    const { data: channels, error: channelError } = await supabase
      .from('youtube_channels')
      .select('channel_id, customer_id, customers!inner(user_id)')
      .eq('is_active', true)
      .limit(1);
    
    if (!channels || channels.length === 0) {
      console.log('⚠️ No active channels found for testing');
      return { success: false, reason: 'No test channels available' };
    }

    const testChannel = channels[0];
    console.log('🧪 Testing with channel:', testChannel.channel_id);

    // Test the YouTube monitor function with test mode
    const { data, error } = await supabase.functions.invoke('youtube-monitor', {
      body: {
        channelId: testChannel.channel_id,
        customerId: testChannel.customer_id,
        userId: testChannel.customers.user_id,
        test: true // Test mode - should return quickly
      }
    });

    console.log('📺 YouTube Monitor Test Result:', {
      success: !error,
      data: data,
      error: error?.message
    });

    return { success: !error, data, error };

  } catch (error) {
    console.error('❌ Error testing YouTube monitor:', error);
    return { success: false, error: error.message };
  }
}

// Test 3: Test Article Generation with Claude Enhancement
async function testArticleGeneration() {
  console.log('\n🔍 TEST 3: Article Generation with Claude Enhancement');
  
  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.log('❌ No authenticated user found');
      return;
    }

    // Get a test customer
    const { data: customers, error: customerError } = await supabase
      .from('customers')
      .select('id, user_id')
      .eq('user_id', user.id)
      .limit(1);
    
    if (!customers || customers.length === 0) {
      console.log('⚠️ No customer record found for testing');
      return { success: false, reason: 'No customer record' };
    }

    const customerId = customers[0].id;

    // Create a test preview for article generation
    const testPreview = {
      customer_id: customerId,
      user_id: user.id,
      video_id: 'test_video_123',
      channel_name: 'Test Channel',
      video_title: 'Test Video for Article Generation',
      video_url: 'https://www.youtube.com/watch?v=test_video_123',
      suggested_title: 'Test Article: How to Fix YouTube-to-Article Workflow',
      summary: 'This is a test summary for article generation testing. It contains enough content to trigger the article generation process.',
      strategic_value: 'This test article helps validate the workflow fixes.',
      status: 'approved'
    };

    // Insert test preview
    const { data: preview, error: previewError } = await supabase
      .from('article_previews')
      .insert(testPreview)
      .select()
      .single();

    if (previewError) {
      console.error('❌ Error creating test preview:', previewError);
      return { success: false, error: previewError.message };
    }

    console.log('📝 Created test preview:', preview.id.substring(0, 8));

    // Test the unified article generation function
    const { data, error } = await supabase.functions.invoke('unified-article-generation', {
      body: {
        preview_ids: [preview.id],
        user_id: user.id,
        customer_id: customerId
      }
    });

    console.log('📰 Article Generation Test Result:', {
      success: !error,
      generated_count: data?.generated_count || 0,
      error: error?.message
    });

    // Clean up test preview
    await supabase
      .from('article_previews')
      .delete()
      .eq('id', preview.id);

    console.log('🧹 Cleaned up test preview');

    return { success: !error, data, error };

  } catch (error) {
    console.error('❌ Error testing article generation:', error);
    return { success: false, error: error.message };
  }
}

// Test 4: Test Claude Enhancement Specifically
async function testClaudeEnhancement() {
  console.log('\n🔍 TEST 4: Claude Enhancement Test');
  
  try {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.log('❌ No authenticated user found');
      return;
    }

    // Check if Claude key is available
    const { data: claudeKeys, error: claudeError } = await supabase
      .from('platform_api_keys')
      .select('api_key')
      .eq('provider', 'anthropic')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1);

    if (!claudeKeys || claudeKeys.length === 0) {
      console.log('⚠️ No Claude API key found - enhancement will be skipped');
      return { success: false, reason: 'No Claude API key available' };
    }

    console.log('🧠 Claude API key found, enhancement should work');

    // Get an existing article to test enhancement
    const { data: articles, error: articleError } = await supabase
      .from('articles')
      .select('id, title, content, customer_id')
      .eq('user_id', user.id)
      .limit(1);

    if (!articles || articles.length === 0) {
      console.log('⚠️ No existing articles found for enhancement testing');
      return { success: false, reason: 'No articles to test with' };
    }

    const testArticle = articles[0];
    console.log('📰 Testing enhancement on article:', testArticle.title?.substring(0, 50));

    // Test enhancement via the enhance button functionality
    const { data, error } = await supabase.functions.invoke('unified-article-generation', {
      body: {
        article_id: testArticle.id,
        user_id: user.id,
        customer_id: testArticle.customer_id
      }
    });

    console.log('⚡ Claude Enhancement Test Result:', {
      success: !error,
      enhanced: data?.success || false,
      error: error?.message
    });

    return { success: !error, data, error };

  } catch (error) {
    console.error('❌ Error testing Claude enhancement:', error);
    return { success: false, error: error.message };
  }
}

// Run all tests
async function runAllTests() {
  console.log('🚀 RUNNING ALL WORKFLOW TESTS');
  console.log('==============================');
  
  const results = {
    apiKeyAccess: await testApiKeyAccess(),
    youtubeMonitor: await testYouTubeMonitor(),
    articleGeneration: await testArticleGeneration(),
    claudeEnhancement: await testClaudeEnhancement()
  };
  
  console.log('\n📊 TEST RESULTS SUMMARY');
  console.log('========================');
  
  console.log('🔑 API Key Access:', results.apiKeyAccess ? '✅ PASS' : '❌ FAIL');
  console.log('📺 YouTube Monitor:', results.youtubeMonitor?.success ? '✅ PASS' : '❌ FAIL');
  console.log('📰 Article Generation:', results.articleGeneration?.success ? '✅ PASS' : '❌ FAIL');
  console.log('⚡ Claude Enhancement:', results.claudeEnhancement?.success ? '✅ PASS' : '❌ FAIL');
  
  const passCount = Object.values(results).filter(r => r?.success).length;
  const totalTests = 4;
  
  console.log(`\n🎯 OVERALL RESULT: ${passCount}/${totalTests} tests passed`);
  
  if (passCount === totalTests) {
    console.log('🎉 ALL TESTS PASSED! Workflow should be working correctly.');
  } else {
    console.log('⚠️ Some tests failed. Check the detailed results above.');
  }
  
  return results;
}

// Export for use
if (typeof window !== 'undefined') {
  // Browser environment
  window.testWorkflowFixes = runAllTests;
  window.testApiKeyAccess = testApiKeyAccess;
  window.testYouTubeMonitor = testYouTubeMonitor;
  window.testArticleGeneration = testArticleGeneration;
  window.testClaudeEnhancement = testClaudeEnhancement;
  
  console.log('💡 Available test functions:');
  console.log('   - testWorkflowFixes() - Run all tests');
  console.log('   - testApiKeyAccess() - Test API key access');
  console.log('   - testYouTubeMonitor() - Test YouTube monitoring');
  console.log('   - testArticleGeneration() - Test article generation');
  console.log('   - testClaudeEnhancement() - Test Claude enhancement');
} else {
  // Node.js environment
  module.exports = { 
    runAllTests, 
    testApiKeyAccess, 
    testYouTubeMonitor, 
    testArticleGeneration, 
    testClaudeEnhancement 
  };
}