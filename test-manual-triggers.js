// Test script for manual pipeline triggers
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://kwoztrxlpqynyzsxutq.supabase.co',
  'your-anon-key' // Replace with actual key
);

// Test user and customer IDs
const TEST_USER_ID = '65517b9b-945c-4a94-8f99-e6bc2f57f511'; // yacov@ygl.co.il
const TEST_CUSTOMER_ID = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

// Available pipeline stages
const PIPELINE_STAGES = [
  'new_suggestions',
  'queued_generation', 
  'generating_article',
  'awaiting_approval',
  'generating_banner',
  'queued_publishing',
  'published',
  'youtube_monitor',
  'content_queue',
  'stuck_articles'
];

// Available actions
const ACTIONS = ['trigger', 'count', 'list', 'reset'];

async function testManualTrigger(stage, action = 'count') {
  console.log(`\n🧪 Testing ${action} for stage: ${stage}`);
  
  try {
    const { data, error } = await supabase.functions.invoke('manual-pipeline-trigger', {
      body: {
        stage,
        user_id: TEST_USER_ID,
        customer_id: TEST_CUSTOMER_ID,
        action,
        limit: 5
      }
    });

    if (error) {
      console.log(`❌ Error: ${error.message}`);
      return;
    }

    console.log(`✅ Success!`);
    console.log(`📊 Found: ${data.total_found} items`);
    console.log(`🔧 Processed: ${data.processed_count} items`);
    console.log(`📋 Stage: ${data.stage}`);
    console.log(`⚡ Action: ${data.action}`);
    
    if (data.results && data.results.length > 0) {
      console.log(`📝 Results:`);
      data.results.forEach((result, index) => {
        console.log(`  ${index + 1}. Item ${result.item_id}: ${result.result.status}`);
        if (result.result.message) {
          console.log(`     Message: ${result.result.message}`);
        }
      });
    }

  } catch (error) {
    console.log(`❌ Exception: ${error.message}`);
  }
}

async function testAllStages() {
  console.log('🚀 Testing Manual Pipeline Triggers\n');
  console.log('Available stages:', PIPELINE_STAGES.join(', '));
  console.log('Available actions:', ACTIONS.join(', '));
  
  // Test count action for all stages
  for (const stage of PIPELINE_STAGES) {
    await testManualTrigger(stage, 'count');
  }
  
  // Test specific triggers
  console.log('\n🎯 Testing Specific Triggers:');
  
  // Test YouTube monitoring
  await testManualTrigger('youtube_monitor', 'trigger');
  
  // Test stuck articles fix
  await testManualTrigger('stuck_articles', 'trigger');
  
  // Test new suggestions count
  await testManualTrigger('new_suggestions', 'count');
}

async function testSpecificStage(stage, action = 'count') {
  console.log(`\n🎯 Testing ${action} for ${stage}:`);
  await testManualTrigger(stage, action);
}

// Example usage functions
async function triggerYouTubeMonitoring() {
  console.log('📺 Triggering YouTube Monitoring...');
  await testManualTrigger('youtube_monitor', 'trigger');
}

async function fixStuckArticles() {
  console.log('🔧 Fixing Stuck Articles...');
  await testManualTrigger('stuck_articles', 'trigger');
}

async function countAllStages() {
  console.log('📊 Counting items in all stages...');
  for (const stage of PIPELINE_STAGES) {
    await testManualTrigger(stage, 'count');
  }
}

async function listNewSuggestions() {
  console.log('📝 Listing New Suggestions...');
  await testManualTrigger('new_suggestions', 'list');
}

// Main execution
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    // Default: test all stages with count action
    await countAllStages();
  } else if (args.length === 1) {
    // Single argument: test specific stage
    const stage = args[0];
    if (PIPELINE_STAGES.includes(stage)) {
      await testSpecificStage(stage);
    } else {
      console.log(`❌ Invalid stage: ${stage}`);
      console.log(`Available stages: ${PIPELINE_STAGES.join(', ')}`);
    }
  } else if (args.length === 2) {
    // Two arguments: test specific stage with specific action
    const [stage, action] = args;
    if (PIPELINE_STAGES.includes(stage) && ACTIONS.includes(action)) {
      await testSpecificStage(stage, action);
    } else {
      console.log(`❌ Invalid stage or action: ${stage}, ${action}`);
      console.log(`Available stages: ${PIPELINE_STAGES.join(', ')}`);
      console.log(`Available actions: ${ACTIONS.join(', ')}`);
    }
  } else {
    console.log('Usage:');
    console.log('  node test-manual-triggers.js                    # Count all stages');
    console.log('  node test-manual-triggers.js youtube_monitor    # Count specific stage');
    console.log('  node test-manual-triggers.js stuck_articles trigger  # Trigger specific stage');
    console.log('');
    console.log('Examples:');
    console.log('  node test-manual-triggers.js youtube_monitor trigger');
    console.log('  node test-manual-triggers.js new_suggestions count');
    console.log('  node test-manual-triggers.js stuck_articles reset');
  }
}

// Export functions for use in other scripts
export {
  testManualTrigger,
  testAllStages,
  testSpecificStage,
  triggerYouTubeMonitoring,
  fixStuckArticles,
  countAllStages,
  listNewSuggestions,
  PIPELINE_STAGES,
  ACTIONS
};

// Run if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
} 