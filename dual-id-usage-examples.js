// Dual ID Usage Examples - Seamless user_id OR customer_id support
// This shows how to use the dual ID system in your JavaScript code

// Example 1: Insert processing event with user_id
async function insertProcessingEventWithUserId() {
  const { data, error } = await supabase.rpc('insert_processing_events_dual', {
    p_article_id: 'your-article-id',
    p_user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0', // user_id
    p_customer_id: null, // customer_id (null)
    p_event_type: 'approval_service_trigger',
    p_progress_percentage: 30
  });
  
  console.log('✅ Processing event with user_id:', data);
}

// Example 2: Insert processing event with customer_id
async function insertProcessingEventWithCustomerId() {
  const { data, error } = await supabase.rpc('insert_processing_events_dual', {
    p_article_id: 'your-article-id',
    p_user_id: null, // user_id (null)
    p_customer_id: 'your-customer-id', // customer_id
    p_event_type: 'approval_service_trigger',
    p_progress_percentage: 30
  });
  
  console.log('✅ Processing event with customer_id:', data);
}

// Example 3: Update article with user_id
async function updateArticleWithUserId() {
  const { data, error } = await supabase.rpc('update_article_dual', {
    p_article_id: 'your-article-id',
    p_user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0', // user_id
    p_customer_id: null, // customer_id (null)
    p_status: 'generating',
    p_workflow_stage: 'generating_content'
  });
  
  console.log('✅ Article updated with user_id:', data);
}

// Example 4: Update article with customer_id
async function updateArticleWithCustomerId() {
  const { data, error } = await supabase.rpc('update_article_dual', {
    p_article_id: 'your-article-id',
    p_user_id: null, // user_id (null)
    p_customer_id: 'your-customer-id', // customer_id
    p_status: 'generating',
    p_workflow_stage: 'generating_content'
  });
  
  console.log('✅ Article updated with customer_id:', data);
}

// Example 5: Query using dual ID views
async function queryWithDualIdViews() {
  // This view automatically handles both user_id and customer_id
  const { data, error } = await supabase
    .from('processing_events_dual')
    .select('*')
    .eq('effective_user_id', '543ee13b-2aee-46c0-bfde-c3ec127f6af0');
  
  console.log('✅ Dual ID view query:', data);
}

// Example 6: Query articles with dual ID support
async function queryArticlesWithDualId() {
  // This view automatically handles both user_id and customer_id
  const { data, error } = await supabase
    .from('articles_dual')
    .select('*')
    .eq('effective_user_id', '543ee13b-2aee-46c0-bfde-c3ec127f6af0');
  
  console.log('✅ Articles with dual ID:', data);
}

// Example 7: Test the helper functions
async function testHelperFunctions() {
  // Test get_effective_user_id
  const { data: userData, error: userError } = await supabase.rpc('get_effective_user_id', {
    p_user_id: '543ee13b-2aee-46c0-bfde-c3ec127f6af0',
    p_customer_id: null
  });
  
  // Test get_effective_customer_id
  const { data: customerData, error: customerError } = await supabase.rpc('get_effective_customer_id', {
    p_customer_id: 'your-customer-id',
    p_user_id: null
  });
  
  console.log('✅ Effective user_id:', userData);
  console.log('✅ Effective customer_id:', customerData);
}

// Example 8: Updated ApprovalService with dual ID support
class ApprovalServiceDual {
  static async approvePreview(previewId, request) {
    try {
      console.log('🚀 ApprovalService: Approving preview with dual ID support...');
      
      // Call the dual ID function - works with either user_id or customer_id
      const { data, error } = await supabase.rpc('approve_preview_safely', {
        p_preview_id: previewId,
        p_user_id: request.userId, // Can be user_id
        p_customer_id: request.customerId // Can be customer_id
      });
      
      if (error) {
        console.error('❌ Approval failed:', error);
        throw new Error(`Approval failed: ${error.message}`);
      }
      
      console.log('✅ Preview approved with dual ID support:', data);
      return data;
      
    } catch (error) {
      console.error('❌ Exception in approval:', error);
      throw error;
    }
  }
  
  static async triggerArticleGeneration(articleId, request) {
    try {
      console.log('🚀 ApprovalService: Triggering article generation with dual ID...');
      
      // Use dual ID function for article generation
      const { data, error } = await supabase.rpc('trigger_article_generation_dual', {
        p_article_id: articleId,
        p_user_id: request.userId, // Can be user_id
        p_customer_id: request.customerId // Can be customer_id
      });
      
      if (error) {
        console.error('❌ Article generation trigger failed:', error);
      } else {
        console.log('✅ Article generation triggered with dual ID:', data);
      }
      
    } catch (error) {
      console.error('❌ Exception triggering article generation:', error);
    }
  }
}

// Example 9: Updated NewSuggestionsTab with dual ID support
function NewSuggestionsTabDual() {
  const { user } = useAuth();
  
  const handleApprove = async (preview) => {
    try {
      const request = {
        userId: user?.id, // user_id
        customerId: preview.customer_id, // customer_id (if available)
        priority: 'normal'
      };
      
      // This will work with either user_id or customer_id
      await ApprovalServiceDual.approvePreview(preview.id, request);
      
    } catch (error) {
      console.error('❌ Approval failed:', error);
    }
  };
  
  // ... rest of component
}

// Example 10: Migration helper function
async function migrateToDualId() {
  console.log('🔄 Starting dual ID migration...');
  
  // Step 1: Run the dual ID system setup
  const { data: setupData, error: setupError } = await supabase.rpc('setup_dual_id_system');
  
  if (setupError) {
    console.error('❌ Setup failed:', setupError);
    return;
  }
  
  console.log('✅ Dual ID system setup complete:', setupData);
  
  // Step 2: Test with existing data
  const { data: testData, error: testError } = await supabase
    .from('processing_events_dual')
    .select('*')
    .limit(5);
  
  console.log('✅ Dual ID test results:', testData);
  
  console.log('🎉 Dual ID migration complete!');
}

// Export for use in other files
export {
  insertProcessingEventWithUserId,
  insertProcessingEventWithCustomerId,
  updateArticleWithUserId,
  updateArticleWithCustomerId,
  queryWithDualIdViews,
  queryArticlesWithDualId,
  testHelperFunctions,
  ApprovalServiceDual,
  NewSuggestionsTabDual,
  migrateToDualId
}; 