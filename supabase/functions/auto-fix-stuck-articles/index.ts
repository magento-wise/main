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
  content?: string;
  featured_image_url?: string;
  final_approval_at?: string;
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
    console.log('🚨 AUTO-FIX: Starting comprehensive stuck articles detection and fix...');

    const fixes = [];
    let totalFixed = 0;

    // 1. Find articles stuck in queued_for_generation for more than 1 hour
    const oneHourAgo = new Date();
    oneHourAgo.setHours(oneHourAgo.getHours() - 1);

    const { data: stuckInQueue, error: queueError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, queued_for_generation_at, created_at, customer_id, content')
      .eq('workflow_stage', 'queued_for_generation')
      .in('status', ['pending', 'generating'])
      .lt('queued_for_generation_at', oneHourAgo.toISOString());

    if (queueError) {
      console.error('❌ Error fetching stuck queue articles:', queueError);
    } else if (stuckInQueue && stuckInQueue.length > 0) {
      console.log(`🔍 Found ${stuckInQueue.length} articles stuck in queue for >1 hour`);
      
      for (const article of stuckInQueue) {
        try {
          // Force restart generation by updating timestamp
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
              action: 'restart_generation',
              previous_stage: article.workflow_stage,
              success: true
            });
            totalFixed++;
            console.log(`✅ Restarted generation for: ${article.title}`);
          }
        } catch (error) {
          console.error(`❌ Failed to restart article ${article.id}:`, error);
        }
      }
    }

    // 2. Find articles stuck in generating_banner for more than 30 minutes
    const thirtyMinutesAgo = new Date();
    thirtyMinutesAgo.setMinutes(thirtyMinutesAgo.getMinutes() - 30);

    const { data: stuckInBanner, error: bannerError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, created_at, customer_id, featured_image_url')
      .eq('workflow_stage', 'generating_banner')
      .in('status', ['pending', 'generating'])
      .lt('created_at', thirtyMinutesAgo.toISOString());

    if (bannerError) {
      console.error('❌ Error fetching stuck banner articles:', bannerError);
    } else if (stuckInBanner && stuckInBanner.length > 0) {
      console.log(`🔍 Found ${stuckInBanner.length} articles stuck in banner generation`);
      
      for (const article of stuckInBanner) {
        try {
          // Move to awaiting_final_approval to restart banner generation
          const { error: updateError } = await supabase
            .from('articles')
            .update({
              workflow_stage: 'awaiting_final_approval',
              status: 'pending'
            })
            .eq('id', article.id);

          if (!updateError) {
            fixes.push({
              article_id: article.id,
              title: article.title,
              action: 'restart_banner_generation',
              previous_stage: article.workflow_stage,
              success: true
            });
            totalFixed++;
            console.log(`✅ Restarted banner generation for: ${article.title}`);
          }
        } catch (error) {
          console.error(`❌ Failed to restart banner generation for ${article.id}:`, error);
        }
      }
    }

    // 3. Find articles with content but stuck in awaiting_final_approval for more than 2 hours
    const twoHoursAgo = new Date();
    twoHoursAgo.setHours(twoHoursAgo.getHours() - 2);

    const { data: stuckInApproval, error: approvalError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, created_at, customer_id, content, featured_image_url')
      .eq('workflow_stage', 'awaiting_final_approval')
      .not('content', 'is', null)
      .neq('content', '')
      .lt('created_at', twoHoursAgo.toISOString());

    if (approvalError) {
      console.error('❌ Error fetching stuck approval articles:', approvalError);
    } else if (stuckInApproval && stuckInApproval.length > 0) {
      console.log(`🔍 Found ${stuckInApproval.length} articles stuck in approval with content`);
      
      for (const article of stuckInApproval) {
        try {
          // If article has banner, move to publishing. If not, trigger banner generation
          if (article.featured_image_url) {
            const { error: updateError } = await supabase
              .from('articles')
              .update({
                workflow_stage: 'publishing',
                status: 'pending'
              })
              .eq('id', article.id);

            if (!updateError) {
              fixes.push({
                article_id: article.id,
                title: article.title,
                action: 'move_to_publishing',
                previous_stage: article.workflow_stage,
                success: true
              });
              totalFixed++;
              console.log(`✅ Moved to publishing: ${article.title}`);
            }
          } else {
            // Trigger banner generation
            const { error: updateError } = await supabase
              .from('articles')
              .update({
                workflow_stage: 'generating_banner',
                status: 'pending'
              })
              .eq('id', article.id);

            if (!updateError) {
              fixes.push({
                article_id: article.id,
                title: article.title,
                action: 'trigger_banner_generation',
                previous_stage: article.workflow_stage,
                success: true
              });
              totalFixed++;
              console.log(`✅ Triggered banner generation for: ${article.title}`);
            }
          }
        } catch (error) {
          console.error(`❌ Failed to process approval article ${article.id}:`, error);
        }
      }
    }

    // 4. Find articles stuck in publishing for more than 1 hour
    const { data: stuckInPublishing, error: publishingError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, created_at, customer_id')
      .eq('workflow_stage', 'publishing')
      .in('status', ['pending', 'publishing'])
      .lt('created_at', oneHourAgo.toISOString());

    if (publishingError) {
      console.error('❌ Error fetching stuck publishing articles:', publishingError);
    } else if (stuckInPublishing && stuckInPublishing.length > 0) {
      console.log(`🔍 Found ${stuckInPublishing.length} articles stuck in publishing`);
      
      for (const article of stuckInPublishing) {
        try {
          // Move back to awaiting_final_approval to retry
          const { error: updateError } = await supabase
            .from('articles')
            .update({
              workflow_stage: 'awaiting_final_approval',
              status: 'pending'
            })
            .eq('id', article.id);

          if (!updateError) {
            fixes.push({
              article_id: article.id,
              title: article.title,
              action: 'retry_publishing',
              previous_stage: article.workflow_stage,
              success: true
            });
            totalFixed++;
            console.log(`✅ Retrying publishing for: ${article.title}`);
          }
        } catch (error) {
          console.error(`❌ Failed to retry publishing for ${article.id}:`, error);
        }
      }
    }

    // 5. Log all fixes to audit_log
    if (fixes.length > 0) {
      for (const fix of fixes) {
        await supabase
          .from('audit_log')
          .insert({
            action: 'auto_fix_stuck_article',
            table_name: 'articles',
            record_id: fix.article_id,
            old_values: {
              workflow_stage: fix.previous_stage,
              status: 'stuck'
            },
            new_values: {
              action: fix.action,
              timestamp: new Date().toISOString()
            }
          });
      }
    }

    console.log(`🎉 AUTO-FIX Complete! Fixed ${totalFixed} stuck articles`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Auto-fixed ${totalFixed} stuck articles`,
        totalFixed,
        fixes,
        summary: {
          queueRestarts: fixes.filter(f => f.action === 'restart_generation').length,
          bannerRestarts: fixes.filter(f => f.action === 'restart_banner_generation').length,
          movedToPublishing: fixes.filter(f => f.action === 'move_to_publishing').length,
          bannerTriggers: fixes.filter(f => f.action === 'trigger_banner_generation').length,
          publishingRetries: fixes.filter(f => f.action === 'retry_publishing').length
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('❌ Error in auto-fix-stuck-articles function:', error);
    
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