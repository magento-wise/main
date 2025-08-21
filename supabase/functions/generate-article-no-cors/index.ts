import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

// No CORS headers - let the browser handle it
serve(async (req) => {
  console.log('🚀 generate-article-no-cors called:', req.method);
  
  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const requestBody = await req.json();
    console.log('📋 Request body:', JSON.stringify(requestBody, null, 2));
    
    // Handle test mode
    if (requestBody.test_mode) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No-CORS function working',
          test_mode: true
        }),
        { 
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
    
    // Handle actual article generation
    const article_id = requestBody.article_id;
    const user_id = requestBody.user_id;
    
    if (!article_id || !user_id) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Missing article_id or user_id'
        }),
        { 
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
    
    // Update article status to show it's being processed
    const { error: updateError } = await supabaseClient
      .from('articles')
      .update({ 
        status: 'generating',
        workflow_stage: 'generating_content'
      })
      .eq('id', article_id);
    
    if (updateError) {
      console.error('❌ Error updating article:', updateError);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Failed to update article status'
        }),
        { 
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
    
    // Create a processing event
    const { error: eventError } = await supabaseClient
      .from('processing_events')
      .insert({
        article_id: article_id,
        event_type: 'no_cors_generation_started',
        progress_percentage: 10,
        created_at: new Date().toISOString()
      });
    
    if (eventError) {
      console.error('❌ Error creating processing event:', eventError);
    }
    
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Article generation started (no-CORS)',
        article_id: article_id
      }),
      { 
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );
    
  } catch (error) {
    console.error('❌ Function error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Internal server error'
      }),
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}); 