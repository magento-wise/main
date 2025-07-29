import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
    console.log('🚨 EMERGENCY FIX: Starting emergency stuck articles fix...');

    const fixes = [];
    let totalFixed = 0;

    // 1. Find ALL articles stuck for more than 24 hours (emergency threshold)
    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);

    const { data: allStuckArticles, error: stuckError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, created_at, customer_id, content, featured_image_url, queued_for_generation_at')
      .lt('created_at', twentyFourHoursAgo.toISOString())
      .neq('workflow_stage', 'published')
      .neq('status', 'published');

    if (stuckError) {
      console.error('❌ Error fetching stuck articles:', stuckError);
      throw stuckError;
    }

    console.log(`🔍 Found ${allStuckArticles?.length || 0} articles stuck for >24 hours`);

    if (allStuckArticles && allStuckArticles.length > 0) {
      for (const article of allStuckArticles) {
        try {
          console.log(`🚨 Emergency fixing article: ${article.id} - "${article.title}" (stage: ${article.workflow_stage})`);
          
          let newStage = 'awaiting_final_approval';
          let newStatus = 'pending';
          let action = 'emergency_move_to_approval';

          // Determine the best action based on current state
          if (article.workflow_stage === 'queued_for_generation') {
            if (article.content && article.content.length > 100) {
              // Has content, move to approval
              newStage = 'awaiting_final_approval';
              action = 'emergency_move_to_approval';
            } else {
              // No content, restart generation
              newStage = 'queued_for_generation';
              action = 'emergency_restart_generation';
            }
          } else if (article.workflow_stage === 'generating_banner') {
            newStage = 'awaiting_final_approval';
            action = 'emergency_move_to_approval';
          } else if (article.workflow_stage === 'publishing') {
            newStage = 'awaiting_final_approval';
            action = 'emergency_retry_publishing';
          } else if (article.workflow_stage === 'awaiting_final_approval') {
            if (article.featured_image_url) {
              newStage = 'publishing';
              action = 'emergency_move_to_publishing';
            } else {
              newStage = 'generating_banner';
              action = 'emergency_trigger_banner';
            }
          }

          // Update the article
          const { error: updateError } = await supabase
            .from('articles')
            .update({
              workflow_stage: newStage,
              status: newStatus,
              queued_for_generation_at: newStage === 'queued_for_generation' ? new Date().toISOString() : article.queued_for_generation_at
            })
            .eq('id', article.id);

          if (updateError) {
            console.error(`❌ Failed to update article ${article.id}:`, updateError);
            fixes.push({
              article_id: article.id,
              title: article.title,
              action: action,
              success: false,
              error: updateError.message
            });
          } else {
            console.log(`✅ Emergency fixed article: ${article.title} -> ${newStage}`);
            fixes.push({
              article_id: article.id,
              title: article.title,
              action: action,
              previous_stage: article.workflow_stage,
              new_stage: newStage,
              success: true
            });
            totalFixed++;
          }

        } catch (error) {
          console.error(`❌ Error processing article ${article.id}:`, error);
          fixes.push({
            article_id: article.id,
            title: article.title,
            action: 'emergency_fix_failed',
            success: false,
            error: error.message
          });
        }
      }
    }

    // 2. Also fix articles stuck in generation queue for >12 hours (more aggressive)
    const twelveHoursAgo = new Date();
    twelveHoursAgo.setHours(twelveHoursAgo.getHours() - 12);

    const { data: stuckInQueue, error: queueError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, queued_for_generation_at, created_at, customer_id')
      .eq('workflow_stage', 'queued_for_generation')
      .in('status', ['pending', 'generating', 'queued'])
      .lt('queued_for_generation_at', twelveHoursAgo.toISOString());

    if (!queueError && stuckInQueue && stuckInQueue.length > 0) {
      console.log(`🔍 Found ${stuckInQueue.length} articles stuck in queue for >12 hours`);
      
      for (const article of stuckInQueue) {
        try {
          // Force restart by updating timestamp
          const { error: updateError } = await supabase
            .from('articles')
            .update({
              queued_for_generation_at: new Date().toISOString(),
              status: 'pending'
            })
            .eq('id', article.id);

          if (!updateError) {
            fixes.push({
              article_id: article.id,
              title: article.title,
              action: 'force_restart_generation',
              previous_stage: article.workflow_stage,
              success: true
            });
            totalFixed++;
            console.log(`✅ Force restarted generation for: ${article.title}`);
          }
        } catch (error) {
          console.error(`❌ Failed to restart article ${article.id}:`, error);
        }
      }
    }

    // 3. Log all emergency fixes
    if (fixes.length > 0) {
      for (const fix of fixes) {
        await supabase
          .from('audit_log')
          .insert({
            action: 'emergency_fix_stuck_article',
            table_name: 'articles',
            record_id: fix.article_id,
            old_values: {
              workflow_stage: fix.previous_stage,
              status: 'stuck_for_24h'
            },
            new_values: {
              action: fix.action,
              new_stage: fix.new_stage,
              timestamp: new Date().toISOString()
            }
          });
      }
    }

    console.log(`🎉 EMERGENCY FIX Complete! Fixed ${totalFixed} stuck articles`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Emergency fixed ${totalFixed} stuck articles`,
        totalFixed,
        fixes,
        summary: {
          emergencyFixes: fixes.filter(f => f.action.startsWith('emergency_')).length,
          forceRestarts: fixes.filter(f => f.action === 'force_restart_generation').length,
          totalStuckFound: allStuckArticles?.length || 0,
          queueStuckFound: stuckInQueue?.length || 0
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('❌ Error in emergency-fix-stuck-articles function:', error);
    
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