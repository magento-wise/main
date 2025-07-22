import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { user_id, customer_id, article_id, preview_ids } = await req.json();

    if (!user_id || !customer_id) {
      throw new Error('Missing required parameters: user_id and customer_id');
    }

    console.log(`Processing article generation for user ${user_id}, customer ${customer_id}`);

    // Case 1: Generate content for an existing article (from queued_for_generation stage)
    if (article_id) {
      console.log(`Generating content for existing article: ${article_id}`);
      
      const { data: article, error: articleError } = await supabaseClient
        .from('articles')
        .select('*')
        .eq('id', article_id)
        .eq('customer_id', customer_id)
        .single();

      if (articleError || !article) {
        console.error('Error fetching article:', articleError);
        throw new Error('Article not found');
      }

      // Find the related preview using the direct preview_id relationship
      let preview = null;
      
      if (article.preview_id) {
        const { data: previewData, error: previewError } = await supabaseClient
          .from('article_previews')
          .select('*')
          .eq('id', article.preview_id)
          .maybeSingle();

        if (previewError) {
          console.error('Error fetching preview by ID:', previewError);
        } else {
          preview = previewData;
        }
      }
      
      // If no preview found by ID, try to find by video_id and title as fallback
      if (!preview) {
        const { data: fallbackPreview, error: fallbackError } = await supabaseClient
          .from('article_previews')
          .select('*')
          .eq('video_id', article.video_id)
          .eq('customer_id', customer_id)
          .maybeSingle();

        if (fallbackError) {
          console.error('Error fetching fallback preview:', fallbackError);
        } else {
          preview = fallbackPreview;
        }
      }
      
      // If still no preview found, create a minimal preview object for generation
      if (!preview) {
        console.warn('No preview found, creating minimal preview data for article generation');
        preview = {
          suggested_title: article.title,
          summary: `Article content for: ${article.title}`,
          strategic_value: 'Valuable content for audience engagement',
          channel_name: article.channel_name || 'Unknown Channel',
          video_title: article.title,
          video_id: article.video_id
        };
      }

      // Generate content for the existing article
      const generatedContent = await generateArticleContent(supabaseClient, preview, customer_id, user_id);
      
      // Update the article with generated content
      const { error: updateError } = await supabaseClient
        .from('articles')
        .update({
          content: generatedContent.content,
          excerpt: generatedContent.excerpt,
          workflow_stage: 'awaiting_final_approval',
          full_article_generated_at: new Date().toISOString(),
          status: 'pending'
        })
        .eq('id', article_id);

      if (updateError) {
        console.error('Error updating article:', updateError);
        throw new Error('Failed to update article');
      }

      // Trigger banner generation for the article
      console.log(`Triggering banner generation for article: ${article_id}`);
      try {
        const { error: bannerError } = await supabaseClient.functions.invoke('auto-banner-generation', {
          body: {
            articleId: article_id,
            userId: user_id,
            customerId: customer_id
          }
        });

        if (bannerError) {
          console.error('Banner generation failed:', bannerError);
          // Don't fail the whole process if banner generation fails
        } else {
          console.log(`Banner generation triggered successfully for article: ${article_id}`);
        }
      } catch (bannerGenError) {
        console.error('Error triggering banner generation:', bannerGenError);
        // Continue without failing the main process
      }

      console.log(`Successfully generated content for article: ${article.title}`);
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Article content generated successfully',
          article_id: article_id
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Case 2: Generate articles from approved previews (original functionality)
    if (preview_ids && preview_ids.length > 0) {
      console.log(`Generating articles from ${preview_ids.length} previews`);
      
      const { data: previews, error: previewError } = await supabaseClient
        .from('article_previews')
        .select('*')
        .in('id', preview_ids)
        .eq('user_id', user_id)
        .eq('status', 'approved');

      if (previewError) {
        console.error('Error fetching previews:', previewError);
        throw new Error('Failed to fetch approved previews');
      }

      if (!previews || previews.length === 0) {
        throw new Error('No approved previews found');
      }

      const generatedArticles = [];

      for (const preview of previews) {
        try {
          const generatedContent = await generateArticleContent(supabaseClient, preview, customer_id, user_id);
          
          // Create new article
          const { data: article, error: articleError } = await supabaseClient
            .from('articles')
            .insert({
              customer_id: customer_id,
              title: preview.suggested_title,
              content: generatedContent.content,
              excerpt: generatedContent.excerpt,
              status: 'pending',
              workflow_stage: 'awaiting_final_approval',
              channel_name: preview.channel_name,
              video_id: preview.video_id,
              full_article_generated_at: new Date().toISOString()
            })
            .select()
            .single();

          if (articleError) {
            console.error('Error creating article:', articleError);
            throw new Error('Failed to create article');
          }

          // Update preview status
          const { error: updateError } = await supabaseClient
            .from('article_previews')
            .update({ 
              status: 'published',
              article_id: article.id 
            })
            .eq('id', preview.id);

          if (updateError) {
            console.error('Error updating preview:', updateError);
          }

          // Trigger banner generation for the new article
          console.log(`Triggering banner generation for new article: ${article.id}`);
          try {
            const { error: bannerError } = await supabaseClient.functions.invoke('auto-banner-generation', {
              body: {
                articleId: article.id,
                userId: user_id,
                customerId: customer_id
              }
            });

            if (bannerError) {
              console.error('Banner generation failed for new article:', bannerError);
              // Don't fail the whole process if banner generation fails
            } else {
              console.log(`Banner generation triggered successfully for new article: ${article.id}`);
            }
          } catch (bannerGenError) {
            console.error('Error triggering banner generation for new article:', bannerGenError);
            // Continue without failing the main process
          }

          generatedArticles.push(article);
          console.log(`Successfully generated article: ${article.title}`);

        } catch (error) {
          console.error(`Error processing preview ${preview.id}:`, error);
        }
      }

      if (generatedArticles.length === 0) {
        throw new Error('Failed to generate any articles');
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          generated_count: generatedArticles.length,
          articles: generatedArticles 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    throw new Error('Either article_id or preview_ids must be provided');

  } catch (error) {
    console.error('Error in unified-article-generation function:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message || 'An unexpected error occurred',
        success: false 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

async function generateArticleContent(supabaseClient: any, preview: any, customer_id: string, user_id: string) {
  console.log(`Generating content for preview: ${preview.suggested_title}`);

  // Get customer's content strategy settings
  const { data: customer, error: customerError } = await supabaseClient
    .from('customers')
    .select('strategy_settings, brand_settings')
    .eq('id', customer_id)
    .single();

  if (customerError) {
    console.error('Error fetching customer settings:', customerError);
    throw new Error('Failed to fetch customer settings');
  }

  // Fetch custom instructions from /strategy page
  const { data: customInstructions, error: customInstructionsError } = await supabaseClient
    .from('user_prompt_overrides')
    .select('custom_prompt_content, updated_at, metadata')
    .eq('user_id', user_id)
    .eq('customer_id', customer_id)
    .eq('prompt_type', 'content_generation')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (customInstructionsError) {
    console.error('Error fetching custom instructions:', customInstructionsError);
  }

  // Extract user's personalized strategy settings
  const strategySettings = customer?.strategy_settings || {};
  
  // Combine ALL custom instructions from strategy page
  const allCustomInstructions = customInstructions?.map(inst => inst.custom_prompt_content).filter(Boolean) || [];
  
  // Also get the free prompt from strategy settings
  const strategyCustomPrompt = strategySettings.customPrompt || '';
  if (strategyCustomPrompt) {
    allCustomInstructions.push(strategyCustomPrompt);
  }

  // Combine all custom instructions
  const userCustomInstructions = allCustomInstructions.length > 0 ? allCustomInstructions.join('\n\n') : null;

  // Extract language from strategy settings, default to English
  let customerLanguage = 'English';
  if (customer?.strategy_settings && typeof customer.strategy_settings === 'object') {
    const settings = customer.strategy_settings as Record<string, any>;
    const langSetting = settings.language;
    
    if (langSetting) {
      const languageMap: Record<string, string> = {
        'hebrew': 'Hebrew',
        'english': 'English',
        'spanish': 'Spanish',
        'french': 'French',
        'german': 'German',
        'italian': 'Italian',
        'portuguese': 'Portuguese',
        'russian': 'Russian',
        'chinese': 'Chinese',
        'japanese': 'Japanese',
        'korean': 'Korean',
        'arabic': 'Arabic'
      };
      customerLanguage = languageMap[langSetting.toLowerCase()] || langSetting;
    }
  }

  console.log(`Customer language setting: ${customerLanguage}`);

  const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openaiApiKey) {
    throw new Error('OpenAI API key not configured');
  }

  const contentPrompt = `
You are an expert content writer. Generate a comprehensive, high-quality article based on the following preview:

Title: ${preview.suggested_title}
Summary: ${preview.summary}
Strategic Value: ${preview.strategic_value}
Channel: ${preview.channel_name}
Video Title: ${preview.video_title}

MANDATORY LANGUAGE REQUIREMENT: 
🔴 CRITICAL: Write EVERYTHING in ${customerLanguage}. This is non-negotiable.
🔴 ALL text must be in ${customerLanguage} - no exceptions.
🔴 If you see this instruction, you MUST respond exclusively in ${customerLanguage}.

Requirements:
- Create an engaging, well-structured article of 1000-1500 words
- Use a professional, informative tone
- Include relevant subheadings (H2, H3)
- Write for SEO optimization
- Make it valuable for the target audience
- Include practical insights and actionable advice
- LANGUAGE: ${customerLanguage} (ABSOLUTE REQUIREMENT)
         
         ${userCustomInstructions ? `
         **CUSTOM USER INSTRUCTIONS (HIGHEST PRIORITY):**
         ${userCustomInstructions}
         
         **CRITICAL:** These custom instructions above must be followed precisely throughout the article generation process.
         ` : ''}

         Content Strategy Context:
         ${customer?.strategy_settings ? JSON.stringify(customer.strategy_settings) : 'Focus on creating valuable, authoritative content'}

         Generate only the article content without any preamble or explanations.
         REMEMBER: Write everything in ${customerLanguage}!
`;

  // Generate article content using OpenAI
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openaiApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4.1-2025-04-14',
      messages: [
        { 
          role: 'system', 
          content: `You are an expert content writer specializing in creating high-quality, SEO-optimized articles. 

CRITICAL LANGUAGE REQUIREMENT: You MUST write ALL content in ${customerLanguage}. This is absolutely mandatory.
- Every single word, sentence, and paragraph must be in ${customerLanguage}
- Do not mix languages under any circumstances
- If you cannot write in ${customerLanguage}, clearly state this limitation

Your expertise includes understanding cultural nuances and writing styles appropriate for ${customerLanguage}-speaking audiences.`
        },
        { 
          role: 'user', 
          content: contentPrompt
        }
      ],
      temperature: 0.7,
      max_tokens: 3000,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const aiResponse = await response.json();
  const generatedContent = aiResponse.choices[0].message.content;

  // Create excerpt from first 200 characters
  const excerpt = generatedContent.substring(0, 200).trim() + '...';

  return {
    content: generatedContent,
    excerpt: excerpt
  };
}