import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    console.log('🔧 Starting stuck articles analysis and fix...')

    // 1. Find articles with final_approval_at but still in awaiting_final_approval
    const { data: stuckFinalApproval, error: stuckError } = await supabaseClient
      .from('articles')
      .select('id, title, workflow_stage, final_approval_at, featured_image_url')
      .eq('workflow_stage', 'awaiting_final_approval')
      .not('final_approval_at', 'is', null)

    if (stuckError) {
      console.error('Error finding stuck articles:', stuckError)
      throw stuckError
    }

    console.log(`📊 Found ${stuckFinalApproval?.length || 0} articles stuck in final approval`)

    // 2. Find articles with banners generated but stuck in awaiting_final_approval (consolidated stage)
    const { data: stuckBannerApproval, error: bannerError } = await supabaseClient
      .from('articles')
      .select('id, title, workflow_stage, final_approval_at, featured_image_url')
      .eq('workflow_stage', 'awaiting_final_approval')
      .not('featured_image_url', 'is', null)

    if (bannerError) {
      console.error('Error finding stuck banner articles:', bannerError)
      throw bannerError
    }

    console.log(`📊 Found ${stuckBannerApproval?.length || 0} articles stuck in banner approval`)

    const fixes = []

    // 3. Fix articles that should move from final approval to banner approval
    if (stuckFinalApproval && stuckFinalApproval.length > 0) {
      for (const article of stuckFinalApproval) {
        console.log(`🔧 Moving article "${article.title}" from awaiting_final_approval to publishing (consolidated workflow)`)
        
        const { error: updateError } = await supabaseClient
          .from('articles')
          .update({
            workflow_stage: 'publishing_queue'
          })
          .eq('id', article.id)

        if (updateError) {
          console.error(`❌ Failed to update article ${article.id}:`, updateError)
          fixes.push({ 
            id: article.id, 
            title: article.title, 
            action: 'move_to_banner_approval',
            success: false, 
            error: updateError.message 
          })
        } else {
          console.log(`✅ Successfully moved article "${article.title}" to banner approval`)
          fixes.push({ 
            id: article.id, 
            title: article.title, 
            action: 'move_to_banner_approval',
            success: true 
          })
        }
      }
    }

    // 4. Fix articles that should move from banner approval to publishing
    if (stuckBannerApproval && stuckBannerApproval.length > 0) {
      for (const article of stuckBannerApproval) {
        console.log(`🔧 Moving article "${article.title}" from awaiting_final_approval to publishing`)
        
        const { error: updateError } = await supabaseClient
          .from('articles')
          .update({
            workflow_stage: 'publishing'
          })
          .eq('id', article.id)

        if (updateError) {
          console.error(`❌ Failed to update article ${article.id}:`, updateError)
          fixes.push({ 
            id: article.id, 
            title: article.title, 
            action: 'move_to_publishing',
            success: false, 
            error: updateError.message 
          })
        } else {
          console.log(`✅ Successfully moved article "${article.title}" to publishing`)
          fixes.push({ 
            id: article.id, 
            title: article.title, 
            action: 'move_to_publishing',
            success: true 
          })
        }
      }
    }

    // 5. Summary
    const successCount = fixes.filter(f => f.success).length
    const errorCount = fixes.filter(f => !f.success).length

    console.log(`📊 Fix Summary: ${successCount} successful, ${errorCount} errors`)

    return new Response(
      JSON.stringify({ 
        success: true,
        message: `Fixed ${successCount} stuck articles`,
        fixes,
        summary: {
          totalFixed: successCount,
          errors: errorCount,
          stuckFinalApproval: stuckFinalApproval?.length || 0,
          stuckBannerApproval: stuckBannerApproval?.length || 0
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ Fix stuck articles error:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        details: 'Failed to fix stuck articles'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
        status: 500 
      }
    )
  }
})