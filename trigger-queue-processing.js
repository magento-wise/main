// Script to manually trigger the process-queued-articles function
// This will help us test if the generation system is working

const { createClient } = require('@supabase/supabase-js');

// Configuration - replace with your actual values
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://your-project.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function checkQueueStatus() {
  console.log('🔍 Checking current queue status...');
  
  try {
    // Check how many articles are in queued_for_generation
    const { data: queuedArticles, error: queueError } = await supabase
      .from('articles')
      .select('id, title, status, created_at, customer_id')
      .eq('workflow_stage', 'queued_for_generation')
      .eq('status', 'pending');

    if (queueError) {
      console.error('❌ Error checking queue:', queueError);
      return;
    }

    console.log(`📋 Found ${queuedArticles?.length || 0} articles in queue`);
    
    if (queuedArticles && queuedArticles.length > 0) {
      console.log('📊 Sample articles in queue:');
      queuedArticles.slice(0, 5).forEach((article, index) => {
        console.log(`  ${index + 1}. ${article.title} (ID: ${article.id})`);
      });
    }

    return queuedArticles?.length || 0;
  } catch (error) {
    console.error('❌ Error in checkQueueStatus:', error);
    return 0;
  }
}

async function triggerQueueProcessing() {
  console.log('🚀 Triggering queue processing...');
  
  try {
    // Call the process-queued-articles function
    const { data, error } = await supabase.functions.invoke('process-queued-articles', {
      body: {}
    });

    if (error) {
      console.error('❌ Error calling process-queued-articles:', error);
      return false;
    }

    console.log('✅ Queue processing triggered successfully');
    console.log('📊 Results:', data);
    
    return true;
  } catch (error) {
    console.error('❌ Error triggering queue processing:', error);
    return false;
  }
}

async function checkProcessingEvents() {
  console.log('🔍 Checking recent processing events...');
  
  try {
    const { data: events, error } = await supabase
      .from('processing_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      console.error('❌ Error checking processing events:', error);
      return;
    }

    console.log(`📊 Found ${events?.length || 0} recent processing events`);
    
    if (events && events.length > 0) {
      console.log('📋 Recent events:');
      events.forEach((event, index) => {
        console.log(`  ${index + 1}. ${event.event_type} - ${event.created_at}`);
      });
    }
  } catch (error) {
    console.error('❌ Error in checkProcessingEvents:', error);
  }
}

async function testArticleGeneration() {
  console.log('🧪 Testing article generation with a single article...');
  
  try {
    // Find a single article in queue to test
    const { data: testArticle, error: articleError } = await supabase
      .from('articles')
      .select('id, title, preview_id')
      .eq('workflow_stage', 'queued_for_generation')
      .eq('status', 'pending')
      .limit(1)
      .single();

    if (articleError || !testArticle) {
      console.log('⚠️ No test article found in queue');
      return false;
    }

    console.log(`🧪 Testing with article: ${testArticle.title} (ID: ${testArticle.id})`);

    // Call the generate-full-article function directly
    const { data, error } = await supabase.functions.invoke('generate-full-article', {
      body: {
        article_id: testArticle.id,
        preview_id: testArticle.preview_id
      }
    });

    if (error) {
      console.error('❌ Error testing article generation:', error);
      return false;
    }

    console.log('✅ Test article generation completed');
    console.log('📊 Test results:', data);
    
    return true;
  } catch (error) {
    console.error('❌ Error in testArticleGeneration:', error);
    return false;
  }
}

async function main() {
  console.log('🔧 Starting queue processing diagnostics...\n');

  // Step 1: Check current queue status
  const queueCount = await checkQueueStatus();
  
  if (queueCount === 0) {
    console.log('✅ No articles in queue - system is working properly');
    return;
  }

  console.log(`\n📋 Found ${queueCount} articles in queue. Starting processing...\n`);

  // Step 2: Check recent processing events
  await checkProcessingEvents();
  console.log('');

  // Step 3: Test with a single article first
  console.log('🧪 Testing with single article first...');
  const testSuccess = await testArticleGeneration();
  
  if (!testSuccess) {
    console.log('❌ Single article test failed - stopping here');
    return;
  }

  console.log('\n✅ Single article test successful. Triggering full queue processing...\n');

  // Step 4: Trigger full queue processing
  const processingSuccess = await triggerQueueProcessing();
  
  if (processingSuccess) {
    console.log('\n✅ Queue processing triggered successfully');
    console.log('⏳ Check the Supabase dashboard for function logs');
  } else {
    console.log('\n❌ Queue processing failed');
  }

  // Step 5: Check queue status again after processing
  console.log('\n🔍 Checking queue status after processing...');
  await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
  await checkQueueStatus();
}

// Run the main function
main().catch(console.error); 