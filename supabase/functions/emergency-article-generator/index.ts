import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.9';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🚨 Emergency Article Generator - Starting...');
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anthropicApiKey = Deno.env.get('ANTHROPIC_API_KEY');
    
    if (!anthropicApiKey) {
      throw new Error('ANTHROPIC_API_KEY not configured');
    }
    
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    
    // Get one stuck article to test
    const { data: stuckArticles, error: fetchError } = await supabase
      .from('articles')
      .select(`
        id, title, customer_id, preview_id,
        article_previews!inner(summary, video_id, strategic_fit, strategic_value)
      `)
      .eq('workflow_stage', 'generating_full_article')
      .eq('status', 'pending')
      .is('content', null)
      .limit(1);
      
    if (fetchError) {
      throw new Error(`Failed to fetch stuck articles: ${fetchError.message}`);
    }
    
    if (!stuckArticles || stuckArticles.length === 0) {
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'No stuck articles found to process' 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    const article = stuckArticles[0];
    const preview = article.article_previews;
    
    console.log(`🎯 Processing article: ${article.title}`);
    console.log(`📝 Summary length: ${preview.summary?.length || 0}`);
    
    // Get Claude enhancement prompt
    const { data: promptData, error: promptError } = await supabase
      .from('platform_default_prompts')
      .select('prompt_content')
      .eq('prompt_type', 'claude_enhancement')
      .eq('is_active', true)
      .maybeSingle();
      
    if (promptError || !promptData) {
      throw new Error('Claude enhancement prompt not found');
    }
    
    // Generate article content with Anthropic Claude
    const generatePrompt = `${promptData.prompt_content}

Article Title: ${article.title}
Video Summary: ${preview.summary}
Strategic Fit: ${preview.strategic_fit}
Strategic Value: ${preview.strategic_value}

Please generate a comprehensive, high-quality article based on this information.`;

    console.log('🤖 Calling Anthropic API...');
    
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': anthropicApiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4000,
        messages: [
          {
            role: 'user',
            content: generatePrompt
          }
        ]
      })
    });
    
    if (!anthropicResponse.ok) {
      const errorText = await anthropicResponse.text();
      throw new Error(`Anthropic API error: ${anthropicResponse.status} - ${errorText}`);
    }
    
    const anthropicData = await anthropicResponse.json();
    const generatedContent = anthropicData.content[0].text;
    
    console.log(`✅ Generated content length: ${generatedContent.length}`);
    
    // Update article with generated content and move to awaiting approval
    const { error: updateError } = await supabase
      .from('articles')
      .update({
        content: generatedContent,
        workflow_stage: 'awaiting_final_approval',
        full_article_generated_at: new Date().toISOString(),
        status: 'pending'
      })
      .eq('id', article.id);
      
    if (updateError) {
      throw new Error(`Failed to update article: ${updateError.message}`);
    }
    
    console.log('🎉 Article successfully generated and moved to awaiting approval!');
    
    return new Response(JSON.stringify({
      success: true,
      article_id: article.id,
      title: article.title,
      content_length: generatedContent.length,
      workflow_stage: 'awaiting_final_approval',
      message: 'Article generation completed successfully!'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
    
  } catch (error) {
    console.error('❌ Emergency Article Generator Error:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});