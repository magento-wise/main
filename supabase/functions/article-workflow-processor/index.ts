import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ApprovalRequest {
  articleId: string
  action: 'final_approval' | 'banner_approval' | 'regenerate_banner' | 'move_to_publishing'
  userId: string
  customerId: string
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { articleId, action, userId, customerId }: ApprovalRequest = await req.json()

    console.log(`Processing workflow action: ${action} for article: ${articleId}`)

    // Start background processing using EdgeRuntime.waitUntil for non-blocking execution
    EdgeRuntime.waitUntil(processWorkflowAction(supabaseClient, articleId, action, userId, customerId))

    // Return immediate success response to UI
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Processing started',
        articleId,
        action 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('Workflow processor error:', error)
    return new Response(
      JSON.stringify({ error: 'Failed to start processing' }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})

async function processWorkflowAction(
  supabase: any,
  articleId: string,
  action: string,
  userId: string,
  customerId: string
) {
  try {
    console.log(`Background processing started for article ${articleId}, action: ${action}`)

    // Add processing event to track status
    await supabase
      .from('processing_events')
      .insert({
        customer_id: customerId,
        article_id: articleId,
        event_type: `workflow_${action}`,
        progress_percentage: 0,
        event_data: { action, userId, started_at: new Date().toISOString() }
      })

    // Process action based on type
    switch (action) {
      case 'final_approval':
        await handleFinalApproval(supabase, articleId, customerId)
        break
      case 'banner_approval':
        await handleBannerApproval(supabase, articleId, customerId)
        break
      case 'regenerate_banner':
        await handleBannerRegeneration(supabase, articleId, userId, customerId)
        break
      case 'move_to_publishing':
        await handleMoveToPublishing(supabase, articleId, customerId)
        break
      default:
        throw new Error(`Unknown action: ${action}`)
    }

    // Mark processing as complete
    await supabase
      .from('processing_events')
      .insert({
        customer_id: customerId,
        article_id: articleId,
        event_type: `workflow_${action}_completed`,
        progress_percentage: 100,
        event_data: { action, userId, completed_at: new Date().toISOString() }
      })

    console.log(`Background processing completed for article ${articleId}, action: ${action}`)

  } catch (error) {
    console.error(`Background processing failed for article ${articleId}:`, error)
    
    // Log failure event
    await supabase
      .from('processing_events')
      .insert({
        customer_id: customerId,
        article_id: articleId,
        event_type: `workflow_${action}_failed`,
        progress_percentage: 0,
        event_data: { 
          action, 
          userId, 
          error: error.message, 
          failed_at: new Date().toISOString() 
        }
      })
  }
}

async function handleFinalApproval(supabase: any, articleId: string, customerId: string) {
  // Atomically update article with final approval and move to publishing stage
  const { error } = await supabase
    .from('articles')
    .update({
      final_approval_at: new Date().toISOString(),
      workflow_stage: 'publishing'
    })
    .eq('id', articleId)

  if (error) throw error

  // Create notification for publishing queue
  await supabase
    .from('notifications')
    .insert({
      customer_id: customerId,
      type: 'article_queued_for_publishing',
      title: 'Article Added to Publishing Queue',
      message: 'Your approved article has been added to the publishing queue.',
      data: { article_id: articleId }
    })

  console.log(`Final approval completed for article ${articleId} - moved to publishing stage`)
}

async function handleBannerApproval(supabase: any, articleId: string, customerId: string) {
  // Move article to publishing queue
  const { error } = await supabase
    .from('articles')
    .update({
      workflow_stage: 'publishing'
    })
    .eq('id', articleId)

  if (error) throw error

  // Add to publishing queue
  await supabase
    .from('publishing_queue')
    .insert({
      article_id: articleId,
      customer_id: customerId,
      scheduled_date: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 hour from now
      publish_method: 'manual',
      status: 'pending'
    })

  // Create notification
  await supabase
    .from('notifications')
    .insert({
      customer_id: customerId,
      type: 'article_queued_for_publishing',
      title: 'Article Added to Publishing Queue',
      message: 'Your article with approved banner has been queued for publishing.',
      data: { article_id: articleId }
    })

  console.log(`Banner approval completed for article ${articleId}`)
}

async function handleBannerRegeneration(supabase: any, articleId: string, userId: string, customerId: string) {
  // Reset banner and set stage to generating
  const { error: updateError } = await supabase
    .from('articles')
    .update({
      workflow_stage: 'generating_banner',
      featured_image_url: null
    })
    .eq('id', articleId)

  if (updateError) throw updateError

  // Call banner generation function
  const { error: bannerError } = await supabase.functions.invoke('auto-banner-generation', {
    body: {
      articleId: articleId,
      userId: userId,
      customerId: customerId
    }
  })

  if (bannerError) throw bannerError

  console.log(`Banner regeneration started for article ${articleId}`)
}

async function handleMoveToPublishing(supabase: any, articleId: string, customerId: string) {
  // Move directly to publishing stage
  const { error } = await supabase
    .from('articles')
    .update({
      workflow_stage: 'publishing'
    })
    .eq('id', articleId)

  if (error) throw error

  // Add to publishing queue
  await supabase
    .from('publishing_queue')
    .insert({
      article_id: articleId,
      customer_id: customerId,
      scheduled_date: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      publish_method: 'manual',
      status: 'pending'
    })

  console.log(`Move to publishing completed for article ${articleId}`)
}