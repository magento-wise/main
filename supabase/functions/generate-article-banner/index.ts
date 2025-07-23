import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ArticleData {
  title: string;
  content: string;
  excerpt?: string;
  category: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🎨 Generate Article Banner Function called');
    
    const { articleId, userId, articleData } = await req.json();

    if (!articleId || !userId || !articleData) {
      throw new Error('Article ID, User ID, and Article Data are required');
    }

    // Initialize Supabase client
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log(`🎨 Generating banner for article: ${articleId}`);

    // Step 1: Get user's banner settings
    const { data: bannerSettings, error: settingsError } = await supabase
      .from('user_banner_settings')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (settingsError) {
      console.error('❌ Error fetching banner settings:', settingsError);
      throw new Error(`Failed to fetch banner settings: ${settingsError.message}`);
    }

    if (!bannerSettings) {
      console.log('ℹ️ No banner settings found for user, skipping generation');
      return new Response(JSON.stringify({
        success: false,
        error: 'No banner settings configured'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Step 2: Get OpenAI API key from customer settings
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('brand_settings')
      .eq('user_id', userId)
      .single();

    if (customerError) {
      console.error('❌ Error fetching customer data:', customerError);
      throw new Error(`Failed to fetch customer data: ${customerError.message}`);
    }

    const brandSettings = customer?.brand_settings as any;
    const openaiApiKey = brandSettings?.ai_integrations?.find(
      (integration: any) => integration.type === 'openai'
    )?.apiKey;

    if (!openaiApiKey) {
      console.log('ℹ️ No OpenAI API key found, skipping banner generation');
      return new Response(JSON.stringify({
        success: false,
        error: 'No OpenAI API key configured'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Step 3: Check if banner already exists
    const { data: existingBanner } = await supabase
      .from('article_banners')
      .select('id, banner_url')
      .eq('article_id', articleId)
      .eq('generation_status', 'completed')
      .maybeSingle();

    if (existingBanner) {
      console.log('ℹ️ Banner already exists for article:', articleId);
      return new Response(JSON.stringify({
        success: true,
        bannerUrl: existingBanner.banner_url,
        message: 'Banner already exists'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Step 4: Create banner record with 'generating' status
    const { data: bannerRecord, error: bannerRecordError } = await supabase
      .from('article_banners')
      .insert({
        article_id: articleId,
        generation_status: 'generating',
        generation_started_at: new Date().toISOString(),
        ai_service_used: 'dalle'
      })
      .select()
      .single();

    if (bannerRecordError) {
      console.error('❌ Error creating banner record:', bannerRecordError);
      throw new Error(`Failed to create banner record: ${bannerRecordError.message}`);
    }

    // Step 5: Generate banner prompt
    const bannerPrompt = createArticleSpecificBannerPrompt(articleData, bannerSettings);
    console.log('🎨 Generated banner prompt:', bannerPrompt);

    // Step 6: Call DALL-E API
    try {
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'dall-e-3',
          prompt: bannerPrompt,
          n: 1,
          size: '1792x1024',
          quality: 'standard',
          response_format: 'url'
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`DALL-E API error: ${response.status} ${errorData}`);
      }

      const data = await response.json();
      const imageUrl = data.data[0].url;

      // Step 7: Update banner record with success
      const { error: updateError } = await supabase
        .from('article_banners')
        .update({
          banner_url: imageUrl,
          banner_prompt: bannerPrompt,
          generation_settings: {
            model: 'dall-e-3',
            size: '1792x1024',
            quality: 'standard',
            user_settings: bannerSettings,
            article_context: {
              title: articleData.title,
              category: articleData.category,
              content_length: articleData.content.length,
              excerpt: articleData.excerpt
            }
          },
          banner_width: 1792,
          banner_height: 1024,
          file_format: 'png',
          generation_status: 'completed',
          generation_completed_at: new Date().toISOString()
        })
        .eq('id', bannerRecord.id);

      if (updateError) {
        console.error('❌ Error updating banner record:', updateError);
        throw new Error(`Failed to update banner record: ${updateError.message}`);
      }

      // Step 8: Update article with banner URL
      const { error: articleUpdateError } = await supabase
        .from('articles')
        .update({ featured_image_url: imageUrl })
        .eq('id', articleId);

      if (articleUpdateError) {
        console.error('❌ Error updating article with banner URL:', articleUpdateError);
        // Don't throw here as the banner was generated successfully
      }

      console.log('✅ Banner generated successfully for article:', articleId);

      return new Response(JSON.stringify({
        success: true,
        bannerUrl: imageUrl,
        bannerId: bannerRecord.id,
        message: 'Banner generated successfully'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });

    } catch (dalleError: any) {
      console.error('❌ DALL-E generation failed:', dalleError);
      
      // Update banner record with failure
      await supabase
        .from('article_banners')
        .update({
          generation_status: 'failed',
          error_message: dalleError.message,
          generation_completed_at: new Date().toISOString()
        })
        .eq('id', bannerRecord.id);

      throw new Error(`Banner generation failed: ${dalleError.message}`);
    }

  } catch (error: any) {
    console.error('❌ Generate Article Banner function error:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      details: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function createArticleSpecificBannerPrompt(
  articleData: ArticleData,
  settings: any
): string {
  let prompt = `Create a professional banner image specifically for an article titled "${articleData.title}"`;

  // Add article content context for better relevance
  if (articleData.excerpt) {
    prompt += ` with the following key message: "${articleData.excerpt.substring(0, 200)}..."`;
  } else if (articleData.content) {
    // Extract key themes from article content
    const contentPreview = articleData.content.substring(0, 300).replace(/[^\w\s]/gi, ' ');
    prompt += ` covering topics related to: ${contentPreview}...`;
  }

  // Add category context
  if (articleData.category) {
    prompt += ` in the ${articleData.category} category`;
  }

  // Add design style based on user settings
  if (settings.design_style) {
    prompt += `. Use a ${settings.design_style} design style`;
  }

  // Add visual mood
  if (settings.visual_mood) {
    prompt += ` with a ${settings.visual_mood} mood`;
  }

  // Add banner style
  if (settings.banner_style) {
    prompt += `. Create ${settings.banner_style} visual elements`;
  }

  // Add color information
  const colors = [];
  if (settings.primary_brand_color) colors.push(settings.primary_brand_color);
  if (settings.secondary_brand_color) colors.push(settings.secondary_brand_color);
  if (settings.accent_color) colors.push(settings.accent_color);
  
  if (colors.length > 0) {
    prompt += `. Use these brand colors: ${colors.join(', ')}`;
  }

  // Add color intensity
  if (settings.color_intensity) {
    prompt += ` with ${settings.color_intensity} color intensity`;
  }

  // Add complexity level
  if (settings.complexity_level) {
    prompt += `. Keep the composition ${settings.complexity_level} in complexity`;
  }

  // Add preferred elements
  if (settings.preferred_elements && settings.preferred_elements.length > 0) {
    prompt += `. Include these visual elements: ${settings.preferred_elements.join(', ')}`;
  }

  // Add elements to avoid
  if (settings.avoid_elements && settings.avoid_elements.length > 0) {
    prompt += `. Avoid these elements: ${settings.avoid_elements.join(', ')}`;
  }

  // Add inspiration keywords that relate to the article
  if (settings.inspiration_keywords && settings.inspiration_keywords.length > 0) {
    prompt += `. Draw inspiration from: ${settings.inspiration_keywords.join(', ')} as they relate to the article topic`;
  }

  // Add industry context
  if (settings.business_industry) {
    prompt += `. This is for the ${settings.business_industry} industry`;
  }

  // Add article-specific technical requirements
  prompt += `. Create a horizontal banner that visually represents the specific content and themes of this article about "${articleData.title}". The image should be immediately recognizable as relating to this particular article's subject matter. No text overlays needed.`;

  return prompt;
}