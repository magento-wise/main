import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Find articles stuck in generating for more than 5 minutes
    const { data: stuckArticles, error: findError } = await supabaseClient
      .from('articles')
      .select('id, title, queued_for_generation_at')
      .eq('status', 'generating')
      .lt('queued_for_generation_at', new Date(Date.now() - 5 * 60 * 1000).toISOString());

    if (findError) {
      throw new Error(`Failed to find stuck articles: ${findError.message}`);
    }

    console.log(`Found ${stuckArticles?.length || 0} stuck articles`);

    if (stuckArticles && stuckArticles.length > 0) {
      // Update stuck articles to failed status
      const { data: updatedArticles, error: updateError } = await supabaseClient
        .from('articles')
        .update({ 
          status: 'generation_failed',
          workflow_stage: 'generation_failed'
        })
        .in('id', stuckArticles.map(a => a.id))
        .select('id, title');

      if (updateError) {
        throw new Error(`Failed to update stuck articles: ${updateError.message}`);
      }

      console.log(`Updated ${updatedArticles?.length || 0} stuck articles to failed status`);

      return new Response(
        JSON.stringify({ 
          success: true, 
          fixed_count: updatedArticles?.length || 0,
          fixed_articles: updatedArticles 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      return new Response(
        JSON.stringify({ 
          success: true, 
          fixed_count: 0,
          message: 'No stuck articles found'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error) {
    console.error('❌ Error fixing stuck articles:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});