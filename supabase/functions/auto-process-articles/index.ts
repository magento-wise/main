import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🚀 Auto-process articles worker started');
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Check if there are any articles queued for generation
    const { data: queuedArticles, error: queueError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status')
      .eq('workflow_stage', 'queued_for_generation')
      .eq('status', 'pending')
      .limit(1);

    if (queueError) {
      throw new Error(`Error checking queued articles: ${queueError.message}`);
    }

    if (!queuedArticles || queuedArticles.length === 0) {
      console.log('📋 No articles in queue for processing');
      return new Response(JSON.stringify({
        success: true,
        message: 'No articles in queue',
        processed: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log(`📋 Found ${queuedArticles.length} articles in queue, calling process-queued-articles`);

    // Call the process-queued-articles function
    const { data: result, error: processError } = await supabase.functions.invoke('process-queued-articles', {
      body: {}
    });

    if (processError) {
      console.error('❌ Error calling process-queued-articles:', processError);
      throw processError;
    }

    console.log('✅ Auto-process completed:', result);

    return new Response(JSON.stringify({
      success: true,
      message: 'Auto-process completed',
      result: result
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('❌ Auto-process error:', error);
    
    return new Response(JSON.stringify({
      error: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}); 