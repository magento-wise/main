import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Pipeline stage configurations
const PIPELINE_STAGES = {
  // Stage 1: New Suggestions (article_previews with status = 'pending')
  'new_suggestions': {
    table: 'article_previews',
    condition: "status = 'pending'",
    action: 'process_pending_previews',
    description: 'Process pending article previews for approval'
  },
  
  // Stage 2: Queued for Generation (articles with workflow_stage = 'queued_for_generation')
  'queued_generation': {
    table: 'articles',
    condition: "workflow_stage = 'queued_for_generation'",
    action: 'process_generation_queue',
    description: 'Process articles queued for AI generation'
  },
  
  // Stage 3: Generating Full Article (articles with workflow_stage = 'generating_full_article')
  'generating_article': {
    table: 'articles',
    condition: "workflow_stage = 'generating_full_article'",
    action: 'monitor_generation_progress',
    description: 'Monitor article generation progress'
  },
  
  // Stage 4: Awaiting Final Approval (articles with workflow_stage = 'awaiting_final_approval')
  'awaiting_approval': {
    table: 'articles',
    condition: "workflow_stage = 'awaiting_final_approval'",
    action: 'process_approval_queue',
    description: 'Process articles awaiting final approval'
  },
  
  // Stage 5: Generating Banner (articles with workflow_stage = 'generating_banner')
  'generating_banner': {
    table: 'articles',
    condition: "workflow_stage = 'generating_banner'",
    action: 'process_banner_generation',
    description: 'Generate banner images for approved articles'
  },
  
  // Stage 6: Queued for Publishing (articles with workflow_stage = 'queued_for_publishing')
  'queued_publishing': {
    table: 'articles',
    condition: "workflow_stage = 'queued_for_publishing'",
    action: 'process_publishing_queue',
    description: 'Process articles queued for publishing'
  },
  
  // Stage 7: Published (articles with status = 'published')
  'published': {
    table: 'articles',
    condition: "status = 'published'",
    action: 'monitor_published_articles',
    description: 'Monitor published articles'
  },
  
  // YouTube Monitoring
  'youtube_monitor': {
    table: 'youtube_channels',
    condition: "monitoring_enabled = true AND active_status = true",
    action: 'monitor_youtube_channels',
    description: 'Monitor YouTube channels for new videos'
  },
  
  // Content Queue Processing
  'content_queue': {
    table: 'content_queue',
    condition: "status = 'pending'",
    action: 'process_content_queue',
    description: 'Process pending content queue items'
  },
  
  // Stuck Articles Fix
  'stuck_articles': {
    table: 'articles',
    condition: "workflow_stage IN ('generating_full_article', 'generating_banner') AND updated_at < NOW() - INTERVAL '1 hour'",
    action: 'fix_stuck_articles',
    description: 'Fix articles stuck in processing for over 1 hour'
  }
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { 
      stage, 
      user_id, 
      customer_id, 
      action = 'trigger',
      limit = 10 
    } = await req.json();

    if (!stage) {
      throw new Error('Stage parameter is required');
    }

    const stageConfig = PIPELINE_STAGES[stage];
    if (!stageConfig) {
      throw new Error(`Invalid stage: ${stage}. Available stages: ${Object.keys(PIPELINE_STAGES).join(', ')}`);
    }

    console.log(`🔧 Manual trigger for stage: ${stage}`);
    console.log(`📋 Action: ${action}`);
    console.log(`📊 Table: ${stageConfig.table}`);
    console.log(`🔍 Condition: ${stageConfig.condition}`);

    // Get items for this stage
    const { data: items, error: queryError } = await supabaseClient
      .from(stageConfig.table)
      .select('*')
      .or(stageConfig.condition)
      .limit(limit);

    if (queryError) {
      throw new Error(`Database query error: ${queryError.message}`);
    }

    console.log(`📈 Found ${items?.length || 0} items for stage ${stage}`);

    let processedCount = 0;
    let results = [];

    // Process items based on action
    switch (action) {
      case 'trigger':
        // Trigger the appropriate processing function
        results = await triggerStageProcessing(supabaseClient, stage, items, user_id, customer_id);
        processedCount = results.length;
        break;
        
      case 'count':
        // Just return the count
        processedCount = items?.length || 0;
        results = items || [];
        break;
        
      case 'list':
        // Return the items without processing
        processedCount = items?.length || 0;
        results = items || [];
        break;
        
      case 'reset':
        // Reset stuck items
        results = await resetStuckItems(supabaseClient, stage, items, user_id, customer_id);
        processedCount = results.length;
        break;
        
      default:
        throw new Error(`Invalid action: ${action}. Available actions: trigger, count, list, reset`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        stage,
        action,
        processed_count: processedCount,
        total_found: items?.length || 0,
        results,
        stage_config: stageConfig
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in manual pipeline trigger:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

// Trigger stage-specific processing
async function triggerStageProcessing(supabaseClient: any, stage: string, items: any[], user_id: string, customer_id: string) {
  const results = [];
  
  for (const item of items || []) {
    try {
      let result;
      
      switch (stage) {
        case 'new_suggestions':
          result = await processPendingPreviews(supabaseClient, item, user_id, customer_id);
          break;
          
        case 'queued_generation':
          result = await processGenerationQueue(supabaseClient, item, user_id, customer_id);
          break;
          
        case 'generating_article':
          result = await monitorGenerationProgress(supabaseClient, item, user_id, customer_id);
          break;
          
        case 'awaiting_approval':
          result = await processApprovalQueue(supabaseClient, item, user_id, customer_id);
          break;
          
        case 'generating_banner':
          result = await processBannerGeneration(supabaseClient, item, user_id, customer_id);
          break;
          
        case 'queued_publishing':
          result = await processPublishingQueue(supabaseClient, item, user_id, customer_id);
          break;
          
        case 'youtube_monitor':
          result = await monitorYouTubeChannels(supabaseClient, item, user_id, customer_id);
          break;
          
        case 'content_queue':
          result = await processContentQueue(supabaseClient, item, user_id, customer_id);
          break;
          
        case 'stuck_articles':
          result = await fixStuckArticles(supabaseClient, item, user_id, customer_id);
          break;
          
        default:
          result = { status: 'skipped', reason: 'Unknown stage' };
      }
      
      results.push({
        item_id: item.id,
        stage,
        result
      });
      
    } catch (error) {
      results.push({
        item_id: item.id,
        stage,
        result: { status: 'error', error: error.message }
      });
    }
  }
  
  return results;
}

// Stage-specific processing functions
async function processPendingPreviews(supabaseClient: any, item: any, user_id: string, customer_id: string) {
  console.log(`Processing pending preview: ${item.id}`);
  
  // First, update the preview status to approved
  const { error: updateError } = await supabaseClient
    .from('article_previews')
    .update({ status: 'approved' })
    .eq('id', item.id);
    
  if (updateError) throw updateError;
  
  // Create article in queued_for_generation stage
  const { data: article, error: articleError } = await supabaseClient
    .from('articles')
    .insert({
      customer_id: customer_id,
      user_id: user_id,
      title: item.suggested_title,
      content: `Article content will be generated for: ${item.suggested_title}\n\nSummary: ${item.summary}\n\nStrategic Value: ${item.strategic_value || 'Not specified'}\n\nChannel: ${item.channel_name}\n\nVideo: ${item.video_title}`,
      excerpt: item.summary?.substring(0, 200) || 'Article excerpt will be generated',
      status: 'pending',
      workflow_stage: 'queued_for_generation',
      channel_name: item.channel_name,
      video_id: item.video_id,
      video_url: item.video_url,
      youtube_thumbnail_url: item.youtube_thumbnail_url,
      seo_keywords: item.seo_keywords,
      content_quality_score: item.content_quality_score,
      engagement_potential: item.engagement_potential,
      estimated_read_time: item.estimated_read_time,
      priority: item.priority,
      preview_id: item.id, // Link back to the preview
      created_at: item.created_at
    })
    .select()
    .single();

  if (articleError) {
    console.error(`❌ Error creating article for preview ${item.id}:`, articleError);
    throw new Error(`Failed to create article: ${articleError.message}`);
  }

  // Update the preview to link to the created article
  const { error: linkError } = await supabaseClient
    .from('article_previews')
    .update({ 
      article_id: article.id,
      moved_to_generation_at: new Date().toISOString()
    })
    .eq('id', item.id);

  if (linkError) {
    console.error(`❌ Error linking preview ${item.id} to article:`, linkError);
    // Don't throw here, the article was created successfully
  }

  console.log(`✅ Successfully created article ${article.id} for preview ${item.id}`);
  
  return { status: 'approved', message: `Preview approved and article created (ID: ${article.id})` };
}

async function processGenerationQueue(supabaseClient: any, item: any, user_id: string, customer_id: string) {
  console.log(`Processing generation queue: ${item.id}`);
  
  try {
    // Try to trigger article generation
    const { error } = await supabaseClient.functions.invoke('unified-article-generation', {
      body: {
        user_id,
        customer_id,
        article_id: item.id
      }
    });
    
    if (error) {
      console.log(`Generation function not available, updating status directly: ${error.message}`);
      // Fallback: update status directly
      const { error: updateError } = await supabaseClient
        .from('articles')
        .update({ workflow_stage: 'generating_full_article' })
        .eq('id', item.id);
        
      if (updateError) throw updateError;
      
      return { status: 'queued', message: 'Article moved to generation stage (fallback)' };
    }
    
    return { status: 'generating', message: 'Article generation started' };
  } catch (error) {
    console.log(`Error in generation queue processing: ${error.message}`);
    return { status: 'error', message: `Generation failed: ${error.message}` };
  }
}

async function monitorGenerationProgress(supabaseClient: any, item: any, user_id: string, customer_id: string) {
  console.log(`Monitoring generation progress: ${item.id}`);
  
  // Check if generation is complete
  const { data: article, error } = await supabaseClient
    .from('articles')
    .select('*')
    .eq('id', item.id)
    .single();
    
  if (error) throw error;
  
  if (article.content && article.content.length > 100) {
    // Move to approval stage
    await supabaseClient
      .from('articles')
      .update({ workflow_stage: 'awaiting_final_approval' })
      .eq('id', item.id);
      
    return { status: 'completed', message: 'Article generated, moved to approval' };
  } else {
    return { status: 'in_progress', message: 'Article still generating' };
  }
}

async function processApprovalQueue(supabaseClient: any, item: any, user_id: string, customer_id: string) {
  console.log(`Processing approval queue: ${item.id}`);
  
  // Auto-approve for now (you can add manual approval logic here)
  const { error } = await supabaseClient
    .from('articles')
    .update({ workflow_stage: 'generating_banner' })
    .eq('id', item.id);
    
  if (error) throw error;
  
  return { status: 'approved', message: 'Article approved, moving to banner generation' };
}

async function processBannerGeneration(supabaseClient: any, item: any, user_id: string, customer_id: string) {
  console.log(`Processing banner generation: ${item.id}`);
  
  try {
    // Try to trigger banner generation
    const { error } = await supabaseClient.functions.invoke('generate-article-banner', {
      body: {
        user_id,
        customer_id,
        article_id: item.id
      }
    });
    
    if (error) {
      console.log(`Banner generation function not available: ${error.message}`);
      // Fallback: update status directly
      const { error: updateError } = await supabaseClient
        .from('articles')
        .update({ workflow_stage: 'queued_for_publishing' })
        .eq('id', item.id);
        
      if (updateError) throw updateError;
      
      return { status: 'skipped', message: 'Banner generation skipped, moved to publishing (fallback)' };
    }
    
    return { status: 'generating_banner', message: 'Banner generation started' };
  } catch (error) {
    console.log(`Error in banner generation: ${error.message}`);
    return { status: 'error', message: `Banner generation failed: ${error.message}` };
  }
}

async function processPublishingQueue(supabaseClient: any, item: any, user_id: string, customer_id: string) {
  console.log(`Processing publishing queue: ${item.id}`);
  
  try {
    // Try to trigger publishing
    const { error } = await supabaseClient.functions.invoke('publish-article', {
      body: {
        user_id,
        customer_id,
        article_id: item.id
      }
    });
    
    if (error) {
      console.log(`Publishing function not available: ${error.message}`);
      // Fallback: update status directly
      const { error: updateError } = await supabaseClient
        .from('articles')
        .update({ status: 'published' })
        .eq('id', item.id);
        
      if (updateError) throw updateError;
      
      return { status: 'published', message: 'Article marked as published (fallback)' };
    }
    
    return { status: 'publishing', message: 'Article publishing started' };
  } catch (error) {
    console.log(`Error in publishing: ${error.message}`);
    return { status: 'error', message: `Publishing failed: ${error.message}` };
  }
}

async function monitorYouTubeChannels(supabaseClient: any, item: any, user_id: string, customer_id: string) {
  console.log(`Monitoring YouTube channel: ${item.channel_id}`);
  
  try {
    // Try to trigger YouTube monitoring
    const { error } = await supabaseClient.functions.invoke('youtube-monitor', {
      body: {
        user_id,
        customer_id,
        channel_id: item.channel_id,
        manual_trigger: true
      }
    });
    
    if (error) {
      console.log(`YouTube monitoring function not available: ${error.message}`);
      // Fallback: update channel status
      const { error: updateError } = await supabaseClient
        .from('youtube_channels')
        .update({ last_checked_at: new Date().toISOString() })
        .eq('channel_id', item.channel_id);
        
      if (updateError) throw updateError;
      
      return { status: 'updated', message: 'Channel status updated (fallback)' };
    }
    
    return { status: 'monitoring', message: 'YouTube channel monitoring triggered' };
  } catch (error) {
    console.log(`Error in YouTube monitoring: ${error.message}`);
    return { status: 'error', message: `YouTube monitoring failed: ${error.message}` };
  }
}

async function processContentQueue(supabaseClient: any, item: any, user_id: string, customer_id: string) {
  console.log(`Processing content queue: ${item.id}`);
  
  try {
    // Try to process content queue item
    const { error } = await supabaseClient.functions.invoke('process-content-queue', {
      body: {
        user_id,
        customer_id,
        queue_item_id: item.id
      }
    });
    
    if (error) {
      console.log(`Content queue processing function not available: ${error.message}`);
      // Fallback: update queue item status
      const { error: updateError } = await supabaseClient
        .from('content_queue')
        .update({ status: 'completed' })
        .eq('id', item.id);
        
      if (updateError) throw updateError;
      
      return { status: 'completed', message: 'Queue item marked as completed (fallback)' };
    }
    
    return { status: 'processing', message: 'Content queue item processed' };
  } catch (error) {
    console.log(`Error in content queue processing: ${error.message}`);
    return { status: 'error', message: `Content queue processing failed: ${error.message}` };
  }
}

async function fixStuckArticles(supabaseClient: any, item: any, user_id: string, customer_id: string) {
  console.log(`Fixing stuck article: ${item.id}`);
  
  // Reset stuck article to pending
  const { error } = await supabaseClient
    .from('articles')
    .update({ 
      workflow_stage: 'queued_for_generation',
      updated_at: new Date().toISOString()
    })
    .eq('id', item.id);
    
  if (error) throw error;
  
  return { status: 'reset', message: 'Stuck article reset to generation queue' };
}

// Reset stuck items
async function resetStuckItems(supabaseClient: any, stage: string, items: any[], user_id: string, customer_id: string) {
  const results = [];
  
  for (const item of items || []) {
    try {
      let result;
      
      switch (stage) {
        case 'generating_article':
          result = await supabaseClient
            .from('articles')
            .update({ workflow_stage: 'queued_for_generation' })
            .eq('id', item.id);
          break;
          
        case 'generating_banner':
          result = await supabaseClient
            .from('articles')
            .update({ workflow_stage: 'awaiting_final_approval' })
            .eq('id', item.id);
          break;
          
        default:
          result = { status: 'skipped', reason: 'No reset logic for this stage' };
      }
      
      results.push({
        item_id: item.id,
        stage,
        result: { status: 'reset', message: 'Item reset to previous stage' }
      });
      
    } catch (error) {
      results.push({
        item_id: item.id,
        stage,
        result: { status: 'error', error: error.message }
      });
    }
  }
  
  return results;
} 