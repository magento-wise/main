import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Get stuck articles (no content, in generation stages)
    const { data: stuckArticles, error: fetchError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, created_at')
      .in('workflow_stage', ['queued_for_generation', 'generating_full_article', 'generating_banner'])
      .is('content', null)
      .order('created_at', { ascending: true })

    if (fetchError) {
      throw fetchError
    }

    console.log(`Found ${stuckArticles?.length || 0} stuck articles`)

    const results = []
    
    // Process each stuck article
    for (const article of stuckArticles || []) {
      try {
        console.log(`Processing article: ${article.title} (${article.id})`)
        
        // Update to queued_for_generation to restart the process
        const { error: updateError } = await supabase
          .from('articles')
          .update({ 
            workflow_stage: 'queued_for_generation',
            status: 'pending'
          })
          .eq('id', article.id)

        if (updateError) {
          console.error(`Error updating article ${article.id}:`, updateError)
          results.push({
            id: article.id,
            title: article.title,
            status: 'error',
            error: updateError.message
          })
          continue
        }

        // Trigger the generation process
        const { error: invokeError } = await supabase.functions.invoke('generate-articles', {
          body: { article_id: article.id }
        })

        if (invokeError) {
          console.error(`Error invoking generation for ${article.id}:`, invokeError)
          results.push({
            id: article.id,
            title: article.title,
            status: 'error',
            error: invokeError.message
          })
        } else {
          results.push({
            id: article.id,
            title: article.title,
            status: 'success',
            message: 'Generation triggered'
          })
        }

        // Small delay between articles
        await new Promise(resolve => setTimeout(resolve, 1000))

      } catch (error) {
        console.error(`Error processing article ${article.id}:`, error)
        results.push({
          id: article.id,
          title: article.title,
          status: 'error',
          error: error.message
        })
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Processed ${stuckArticles?.length || 0} stuck articles`,
        results
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('Error in fix-stuck-articles:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})