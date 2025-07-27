import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface StuckArticle {
  id: string;
  title: string;
  workflow_stage: string;
  status: string;
  queued_for_generation_at: string;
  created_at: string;
  customer_id: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  try {
    console.log('🔄 Starting refresh of stuck articles...');

    // Define what constitutes "stuck" - articles that have been in processing states for more than 2 hours
    const stuckThreshold = new Date();
    stuckThreshold.setHours(stuckThreshold.getHours() - 2);

    // Find stuck articles in various processing states
    const { data: stuckArticles, error: fetchError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, queued_for_generation_at, created_at, customer_id')
      .in('workflow_stage', [
        'queued_for_generation',
        'generating',
        // 'awaiting_banner_approval', // Stage removed - consolidated into awaiting_final_approval
        'generating_banner'
      ])
      .in('status', ['generating', 'pending'])
      .lt('queued_for_generation_at', stuckThreshold.toISOString());

    if (fetchError) {
      console.error('❌ Error fetching stuck articles:', fetchError);
      throw fetchError;
    }

    if (!stuckArticles || stuckArticles.length === 0) {
      console.log('✅ No stuck articles found');
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No stuck articles found',
          processed: 0 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      );
    }

    console.log(`🔍 Found ${stuckArticles.length} stuck articles to refresh`);

    let refreshedCount = 0;
    const refreshResults = [];

    // Process each stuck article
    for (const article of stuckArticles as StuckArticle[]) {
      try {
        console.log(`🔄 Processing stuck article: ${article.id} - "${article.title}"`);
        
        // Reset article to queued_for_generation state
        const { error: updateError } = await supabase
          .from('articles')
          .update({
            workflow_stage: 'queued_for_generation',
            status: 'pending',
            queued_for_generation_at: new Date().toISOString(),
          })
          .eq('id', article.id);

        if (updateError) {
          console.error(`❌ Error updating article ${article.id}:`, updateError);
          refreshResults.push({
            article_id: article.id,
            title: article.title,
            success: false,
            error: updateError.message
          });
          continue;
        }

        // Log the refresh action
        await supabase
          .from('audit_log')
          .insert({
            action: 'refresh_stuck_article',
            table_name: 'articles',
            record_id: article.id,
            old_values: {
              workflow_stage: article.workflow_stage,
              status: article.status
            },
            new_values: {
              workflow_stage: 'queued_for_generation',
              status: 'pending',
              queued_for_generation_at: new Date().toISOString()
            }
          });

        refreshedCount++;
        refreshResults.push({
          article_id: article.id,
          title: article.title,
          success: true,
          previous_stage: article.workflow_stage,
          previous_status: article.status
        });

        console.log(`✅ Successfully refreshed article: ${article.id}`);

      } catch (error) {
        console.error(`❌ Error processing article ${article.id}:`, error);
        refreshResults.push({
          article_id: article.id,
          title: article.title,
          success: false,
          error: error.message
        });
      }
    }

    // Also check for stuck content_queue items (if they exist)
    const { data: stuckQueueItems, error: queueFetchError } = await supabase
      .from('content_queue')
      .select('id, video_title, status, created_at, processing_started_at')
      .eq('status', 'processing')
      .lt('processing_started_at', stuckThreshold.toISOString());

    if (!queueFetchError && stuckQueueItems && stuckQueueItems.length > 0) {
      console.log(`🔍 Found ${stuckQueueItems.length} stuck queue items to refresh`);
      
      for (const queueItem of stuckQueueItems) {
        try {
          const { error: queueUpdateError } = await supabase
            .from('content_queue')
            .update({
              status: 'pending',
              processing_started_at: null,
              retry_count: 0,
              last_error: null
            })
            .eq('id', queueItem.id);

          if (!queueUpdateError) {
            refreshedCount++;
            refreshResults.push({
              queue_item_id: queueItem.id,
              video_title: queueItem.video_title,
              success: true,
              type: 'queue_item'
            });
            console.log(`✅ Successfully refreshed queue item: ${queueItem.id}`);
          }
        } catch (error) {
          console.error(`❌ Error refreshing queue item ${queueItem.id}:`, error);
        }
      }
    }

    console.log(`🎉 Refresh complete! Processed ${refreshedCount} stuck items`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully refreshed ${refreshedCount} stuck items`,
        processed: refreshedCount,
        total_found: stuckArticles.length + (stuckQueueItems?.length || 0),
        details: refreshResults
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('❌ Error in refresh-stuck-articles function:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});