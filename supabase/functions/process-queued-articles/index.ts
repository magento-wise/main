import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    });
  }

  try {
    console.log('🚀 Processing queued articles worker started');
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Get articles that are queued for generation
    const { data: queuedArticles, error: queueError } = await supabase
      .from('articles')
      .select(`
        id,
        title,
        workflow_stage,
        status,
        created_at,
        user_id,
        video_id
      `)
      .eq('workflow_stage', 'queued_for_generation')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(10); // Process 10 articles at a time

    if (queueError) {
      throw new Error(`Error fetching queued articles: ${queueError.message}`);
    }

    if (!queuedArticles || queuedArticles.length === 0) {
      console.log('📋 No articles in queue for generation');
      return new Response(JSON.stringify({
        success: true,
        message: 'No articles in queue',
        processed: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log(`📋 Found ${queuedArticles.length} articles in queue`);

    let processedCount = 0;
    let successCount = 0;
    let errorCount = 0;
    const results = [];

    for (const article of queuedArticles) {
      try {
        console.log(`🔄 Processing article: ${article.title}`);
        
        // Find the preview associated with this article
        const { data: preview, error: previewError } = await supabase
          .from('article_previews')
          .select('id, user_id, suggested_title, summary, strategic_value, strategic_fit, video_title, channel_name')
          .eq('generation_article_id', article.id)
          .single();

        if (previewError || !preview) {
          console.log(`⚠️ No preview found for article ${article.id}, skipping`);
          results.push({
            article_id: article.id,
            title: article.title,
            status: 'skipped',
            reason: 'No preview found'
          });
          continue;
        }

        // Call the generate-full-article function
        console.log(`🎯 Calling generate-full-article for preview: ${preview.id}`);
        
        const { data: generationResult, error: generationError } = await supabase.functions.invoke('generate-full-article', {
          body: {
            preview_id: preview.id,
            user_id: preview.user_id,
            article_id: article.id
          }
        });

        if (generationError) {
          console.error(`❌ Error generating article ${article.id}:`, generationError);
          
          // Update article status to failed
          await supabase
            .from('articles')
            .update({
              status: 'generation_failed',
              workflow_stage: 'generation_failed'
            })
            .eq('id', article.id);

          results.push({
            article_id: article.id,
            title: article.title,
            status: 'failed',
            error: generationError.message
          });
          errorCount++;
        } else {
          console.log(`✅ Successfully generated article ${article.id}`);
          
          // Get the generated article content for Claude enhancement
          const { data: generatedArticle, error: articleError } = await supabase
            .from('articles')
            .select('title, content, user_id')
            .eq('id', article.id)
            .single();

          if (articleError || !generatedArticle) {
            console.error(`❌ Error fetching generated article ${article.id}:`, articleError);
          } else if (generatedArticle.content) {
            console.log(`🎨 Starting Claude enhancement for article ${article.id}`);
            
            // Get customer data for enhancement
            const { data: customer, error: customerError } = await supabase
              .from('customers')
              .select('*')
              .eq('id', generatedArticle.user_id)
              .single();

            if (customerError || !customer) {
              console.error(`❌ Error fetching customer data for article ${article.id}:`, customerError);
            } else {
              try {
                // Import and call Claude enhancement
                const { enhanceArticleWithClaude } = await import('./claude-enhancer.ts');
                
                const enhancedResult = await enhanceArticleWithClaude(
                  article.id,
                  generatedArticle.title,
                  generatedArticle.content,
                  customer,
                  supabase
                );

                if (enhancedResult) {
                  console.log(`✅ Claude enhancement completed for article ${article.id}`);
                } else {
                  console.log(`⚠️ Claude enhancement failed for article ${article.id}, using original content`);
                }
              } catch (enhancementError) {
                console.error(`❌ Error during Claude enhancement for article ${article.id}:`, enhancementError);
              }
            }
          }

          results.push({
            article_id: article.id,
            title: article.title,
            status: 'success',
            word_count: generationResult?.word_count || 0
          });
          successCount++;
        }

        processedCount++;
        
        // Add a small delay between processing to avoid overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`❌ Error processing article ${article.id}:`, error);
        
        // Update article status to failed
        await supabase
          .from('articles')
          .update({
            status: 'generation_failed',
            workflow_stage: 'generation_failed'
          })
          .eq('id', article.id);

        results.push({
          article_id: article.id,
          title: article.title,
          status: 'failed',
          error: error.message
        });
        errorCount++;
        processedCount++;
      }
    }

    console.log(`✅ Queue processing completed: ${processedCount} processed, ${successCount} successful, ${errorCount} failed`);

    return new Response(JSON.stringify({
      success: true,
      message: 'Queue processing completed',
      processed: processedCount,
      successful: successCount,
      failed: errorCount,
      results: results
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('❌ Queue processing error:', error);
    
    return new Response(JSON.stringify({
      error: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});