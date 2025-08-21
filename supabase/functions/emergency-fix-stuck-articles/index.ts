import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🚨 Emergency fix for stuck articles started...');
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Step 1: Check current stuck articles
    const { data: stuckArticles, error: checkError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, created_at, content')
      .eq('workflow_stage', 'generating_full_article')
      .eq('status', 'pending');

    if (checkError) {
      console.error('❌ Error checking stuck articles:', checkError);
      throw checkError;
    }

    console.log(`📋 Found ${stuckArticles?.length || 0} stuck articles`);

    let movedToApproval = 0;
    let resetToQueue = 0;

    // Step 2: Process each stuck article
    for (const article of stuckArticles || []) {
      console.log(`🔍 Processing article: ${article.title}`);
      
      const hoursStuck = (new Date().getTime() - new Date(article.created_at).getTime()) / (1000 * 60 * 60);
      
      if (article.content && article.content.length > 100) {
        // Article has content, move to awaiting final approval
        const { error: updateError } = await supabase
          .from('articles')
          .update({
            workflow_stage: 'awaiting_final_approval',
            full_article_generated_at: new Date().toISOString()
          })
          .eq('id', article.id);

        if (!updateError) {
          movedToApproval++;
          console.log(`✅ Moved article "${article.title}" to awaiting final approval`);
        } else {
          console.error(`❌ Failed to move article "${article.title}":`, updateError);
        }
      } else if (hoursStuck > 1) {
        // Article stuck for over 1 hour without content, reset to queue
        const { error: resetError } = await supabase
          .from('articles')
          .update({
            workflow_stage: 'queued_for_generation',
            status: 'pending',
            queued_for_generation_at: new Date().toISOString()
          })
          .eq('id', article.id);

        if (!resetError) {
          resetToQueue++;
          console.log(`🔄 Reset article "${article.title}" to queue for generation`);
        } else {
          console.error(`❌ Failed to reset article "${article.title}":`, resetError);
        }
      }
    }

    // Step 3: Trigger queue processing
    console.log('🚀 Triggering queue processing...');
    try {
      const { error: triggerError } = await supabase.functions.invoke('process-queued-articles', {
        body: { manual: true, trigger: 'emergency_fix' }
      });
      
      if (triggerError) {
        console.error('⚠️ Queue processing trigger failed:', triggerError);
      } else {
        console.log('✅ Queue processing triggered successfully');
      }
    } catch (err) {
      console.error('⚠️ Queue processing trigger error:', err);
    }

    const result = {
      success: true,
      message: 'Emergency fix completed successfully',
      stats: {
        total_stuck_articles: stuckArticles?.length || 0,
        moved_to_approval: movedToApproval,
        reset_to_queue: resetToQueue,
        queue_processing_triggered: true
      },
      next_steps: [
        'Monitor the process-queued-articles function logs',
        'Check for new articles in "Awaiting Final Approval"',
        'Verify article generation pipeline is working'
      ]
    };

    console.log('📊 Fix results:', result.stats);

    return new Response(
      JSON.stringify(result),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('💥 Emergency fix failed:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        message: 'Emergency fix failed'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
})