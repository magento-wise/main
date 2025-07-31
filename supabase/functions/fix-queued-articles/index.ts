import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
      user_id, 
      customer_id, 
      action = 'fix',
      limit = 10 
    } = await req.json();

    console.log(`🔧 Fixing queued articles for user: ${user_id}`);

    // Get stuck articles in queued_for_generation
    const { data: stuckArticles, error: queryError } = await supabaseClient
      .from('articles')
      .select('*')
      .eq('workflow_stage', 'queued_for_generation')
      .lt('updated_at', new Date(Date.now() - 60 * 60 * 1000).toISOString()) // Older than 1 hour
      .limit(limit);

    if (queryError) {
      throw new Error(`Database query error: ${queryError.message}`);
    }

    console.log(`📈 Found ${stuckArticles?.length || 0} stuck articles in queued_for_generation`);

    let processedCount = 0;
    let results = [];

    // Process stuck articles based on action
    switch (action) {
      case 'fix':
        // Reset stuck articles to pending
        for (const article of stuckArticles || []) {
          try {
            const { error: updateError } = await supabaseClient
              .from('articles')
              .update({ 
                workflow_stage: 'pending',
                updated_at: new Date().toISOString()
              })
              .eq('id', article.id);

            if (updateError) {
              results.push({
                article_id: article.id,
                status: 'error',
                error: updateError.message
              });
            } else {
              results.push({
                article_id: article.id,
                status: 'fixed',
                message: 'Article reset to pending stage'
              });
              processedCount++;
            }
          } catch (error) {
            results.push({
              article_id: article.id,
              status: 'error',
              error: error.message
            });
          }
        }
        break;
        
      case 'count':
        // Just return the count
        processedCount = stuckArticles?.length || 0;
        results = stuckArticles || [];
        break;
        
      case 'list':
        // Return the articles without processing
        processedCount = stuckArticles?.length || 0;
        results = stuckArticles || [];
        break;
        
      case 'retry':
        // Retry generation for stuck articles
        for (const article of stuckArticles || []) {
          try {
            // Trigger article generation
            const { error: generationError } = await supabaseClient.functions.invoke('unified-article-generation', {
              body: {
                user_id,
                customer_id,
                article_id: article.id
              }
            });

            if (generationError) {
              results.push({
                article_id: article.id,
                status: 'error',
                error: generationError.message
              });
            } else {
              results.push({
                article_id: article.id,
                status: 'retrying',
                message: 'Article generation restarted'
              });
              processedCount++;
            }
          } catch (error) {
            results.push({
              article_id: article.id,
              status: 'error',
              error: error.message
            });
          }
        }
        break;
        
      default:
        throw new Error(`Invalid action: ${action}. Available actions: fix, count, list, retry`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        action,
        processed_count: processedCount,
        total_found: stuckArticles?.length || 0,
        results,
        message: `Processed ${processedCount} stuck articles in queued_for_generation`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in fix-queued-articles function:', error);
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