import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { action, articleId } = await req.json();

    console.log(`🎨 Banner Generation Fix - Action: ${action}`);

    if (!openaiKey) {
      throw new Error('OpenAI API key not configured');
    }

    switch (action) {
      case 'test_banner_generation':
        return await testBannerGeneration(supabase, openaiKey);
      
      case 'fix_stuck_articles':
        return await fixStuckArticles(supabase);
      
      case 'generate_missing_banners':
        return await generateMissingBanners(supabase, openaiKey);
      
      case 'single_banner_test':
        return await singleBannerTest(supabase, openaiKey, articleId);
      
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error('❌ Banner Generation Fix Error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

async function testBannerGeneration(supabase: any, openaiKey: string) {
  console.log('🧪 Testing banner generation system...');
  
  // Test OpenAI API connectivity
  const apiTest = await fetch('https://api.openai.com/v1/models', {
    headers: { 'Authorization': `Bearer ${openaiKey}` }
  });
  
  if (!apiTest.ok) {
    throw new Error('OpenAI API connectivity failed');
  }

  // Get articles needing banners
  const { data: articlesNeedingBanners } = await supabase
    .from('articles')
    .select('id, title, workflow_stage, featured_image_url')
    .eq('workflow_stage', 'awaiting_banner_approval')
    .is('featured_image_url', null)
    .limit(5);

  // Get banner generation settings for testing
  const { data: bannerSettings } = await supabase
    .from('user_banner_settings')
    .select('*')
    .limit(1);

  const testResults = {
    success: true,
    openaiConnected: true,
    articlesNeedingBanners: articlesNeedingBanners?.length || 0,
    bannerSettingsConfigured: (bannerSettings?.length || 0) > 0,
    sampleArticles: articlesNeedingBanners?.slice(0, 3) || [],
    recommendations: []
  };

  // Add recommendations based on test results
  if (testResults.articlesNeedingBanners === 0) {
    testResults.recommendations.push('No articles currently need banners');
  } else {
    testResults.recommendations.push(`${testResults.articlesNeedingBanners} articles need banners`);
  }

  if (!testResults.bannerSettingsConfigured) {
    testResults.recommendations.push('Configure banner settings in /banner-settings');
  }

  console.log('✅ Banner generation test completed');
  return new Response(
    JSON.stringify(testResults),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function fixStuckArticles(supabase: any) {
  console.log('🔄 Fixing stuck articles in banner approval stage...');
  
  // Find articles stuck awaiting banner approval but missing featured_image_url
  const { data: stuckArticles } = await supabase
    .from('articles')
    .select('id, title, workflow_stage, featured_image_url, customer_id')
    .eq('workflow_stage', 'awaiting_banner_approval')
    .is('featured_image_url', null);

  const fixResults = {
    success: true,
    articlesFound: stuckArticles?.length || 0,
    articlesFixed: 0,
    errors: []
  };

  // Move articles back to awaiting_final_approval to restart the process
  if (stuckArticles && stuckArticles.length > 0) {
    for (const article of stuckArticles) {
      try {
        await supabase
          .from('articles')
          .update({ 
            workflow_stage: 'awaiting_final_approval',
            featured_image_url: null // Clear any partial data
          })
          .eq('id', article.id);
        
        fixResults.articlesFixed++;
        console.log(`Fixed article: ${article.title}`);
      } catch (error) {
        fixResults.errors.push(`Failed to fix article ${article.id}: ${error.message}`);
      }
    }
  }

  console.log(`✅ Fixed ${fixResults.articlesFixed} stuck articles`);
  return new Response(
    JSON.stringify(fixResults),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function generateMissingBanners(supabase: any, openaiKey: string) {
  console.log('🎨 Generating missing banners for articles...');
  
  // Get articles that need banners
  const { data: articles } = await supabase
    .from('articles')
    .select('id, title, content, customer_id, workflow_stage')
    .eq('workflow_stage', 'awaiting_banner_approval')
    .is('featured_image_url', null)
    .limit(3); // Process 3 at a time

  const results = {
    success: true,
    processed: 0,
    generated: 0,
    errors: [],
    banners: []
  };

  if (!articles || articles.length === 0) {
    results.errors.push('No articles found needing banners');
    return new Response(
      JSON.stringify(results),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  for (const article of articles) {
    try {
      results.processed++;
      
      const bannerPrompt = `Create a professional, modern banner image for the article titled "${article.title}". 
        The banner should be clean, visually appealing, and suitable for a business/technology blog. 
        Use vibrant but professional colors. Make it engaging and clickable. 
        Size should be optimized for web display.`;

      // Generate banner with OpenAI
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-image-1',
          prompt: bannerPrompt,
          n: 1,
          size: '1024x1024',
          quality: 'standard'
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`OpenAI API error: ${error}`);
      }

      const result = await response.json();
      const bannerUrl = result.data[0].url;

      // Save banner record
      await supabase
        .from('article_banners')
        .insert({
          article_id: article.id,
          customer_id: article.customer_id,
          user_id: article.customer_id, // Using customer_id as fallback
          banner_url: bannerUrl,
          banner_prompt: bannerPrompt,
          ai_service_used: 'openai_dall_e',
          generation_status: 'completed',
          generation_started_at: new Date().toISOString(),
          generation_completed_at: new Date().toISOString()
        });

      // Update article with banner
      await supabase
        .from('articles')
        .update({
          featured_image_url: bannerUrl,
          workflow_stage: 'awaiting_banner_approval' // Keep in same stage for user review
        })
        .eq('id', article.id);

      results.generated++;
      results.banners.push({
        articleId: article.id,
        title: article.title,
        bannerUrl
      });

      console.log(`✅ Generated banner for: ${article.title}`);
      
      // Add delay between requests to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      results.errors.push(`Failed to generate banner for article ${article.id}: ${error.message}`);
      console.error(`❌ Failed to generate banner for ${article.title}:`, error);
    }
  }

  console.log(`✅ Banner generation complete: ${results.generated}/${results.processed} successful`);
  return new Response(
    JSON.stringify(results),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function singleBannerTest(supabase: any, openaiKey: string, articleId: string) {
  console.log(`🎯 Testing single banner generation for article: ${articleId}`);
  
  if (!articleId) {
    throw new Error('Article ID is required for single banner test');
  }

  // Get article details
  const { data: article } = await supabase
    .from('articles')
    .select('id, title, content, customer_id')
    .eq('id', articleId)
    .single();

  if (!article) {
    throw new Error('Article not found');
  }

  const bannerPrompt = `Professional blog banner for article: "${article.title}". 
    Modern, clean design with vibrant colors. Business/technology style. Web-optimized.`;

  console.log('🎨 Generating test banner...');

  const response = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openaiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-image-1',
      prompt: bannerPrompt,
      n: 1,
      size: '1024x1024',
      quality: 'standard'
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${error}`);
  }

  const result = await response.json();
  const bannerUrl = result.data[0].url;

  console.log('✅ Single banner test successful');
  
  return new Response(
    JSON.stringify({
      success: true,
      articleId,
      articleTitle: article.title,
      bannerUrl,
      prompt: bannerPrompt,
      message: 'Single banner generation test successful'
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}