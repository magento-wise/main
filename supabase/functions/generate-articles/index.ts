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

    const { user_id, customer_id, preview_ids, prompt, maxTokens, temperature, language, isFullArticle, videoData } = await req.json();

    if (!user_id || !customer_id || !preview_ids || preview_ids.length === 0) {
      throw new Error('Missing required parameters');
    }

    console.log(`Processing ${preview_ids.length} previews for user ${user_id}`);

    // Get approved previews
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

    // Fetch ALL custom instructions from /strategy page
    console.log('🎯 Fetching ALL custom instructions from /strategy page...');
    const { data: customInstructions, error: customInstructionsError } = await supabaseClient
      .from('user_prompt_overrides')
      .select('custom_prompt_content, updated_at, metadata')
      .eq('user_id', user_id)
      .eq('customer_id', customer_id)
      .eq('prompt_type', 'content_generation')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (customInstructionsError) {
      console.error('❌ Error fetching custom instructions:', customInstructionsError);
    }

    // Extract user's personalized strategy settings
    const strategySettings = customer?.strategy_settings || {};
    console.log('🧠 User strategy settings found:', Object.keys(strategySettings).length > 0);
    
    // Combine ALL custom instructions from strategy page
    const allCustomInstructions = customInstructions?.map(inst => inst.custom_prompt_content).filter(Boolean) || [];
    console.log('🎯 Custom instructions found:', allCustomInstructions.length, 'active instructions');
    
    // Also get the free prompt from strategy settings
    const strategyCustomPrompt = strategySettings.customPrompt || '';
    if (strategyCustomPrompt) {
      allCustomInstructions.push(strategyCustomPrompt);
      console.log('🎯 Strategy custom prompt added');
    }

    // Combine all custom instructions
    const userCustomInstructions = allCustomInstructions.length > 0 ? allCustomInstructions.join('\n\n') : null;

    // Extract language from strategy settings, default to English
    let customerLanguage = 'English';
    if (customer?.strategy_settings && typeof customer.strategy_settings === 'object') {
      const settings = customer.strategy_settings as Record<string, any>;
      const langSetting = settings.language;
      
      // Map lowercase language codes to proper language names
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

    const generatedArticles = [];

    // Process each preview
    for (const preview of previews) {
      try {
        console.log(`Generating article for preview: ${preview.suggested_title}`);

        // Use the provided prompt if available (for full article generation) or create content generation prompt
        // Prioritize: 1. Passed language parameter, 2. Customer language setting, 3. Default to English
        const finalLanguage = language || customerLanguage || 'English';
        
        const contentPrompt = prompt || `
You are an expert content writer. Generate a comprehensive, high-quality article based on the following preview:

Title: ${preview.suggested_title}
Summary: ${preview.summary}
Strategic Value: ${preview.strategic_value}
Channel: ${preview.channel_name}
Video Title: ${preview.video_title}

MANDATORY LANGUAGE REQUIREMENT: 
🔴 CRITICAL: Write EVERYTHING in ${finalLanguage}. This is non-negotiable.
🔴 ALL text must be in ${finalLanguage} - no exceptions.
🔴 If you see this instruction, you MUST respond exclusively in ${finalLanguage}.

Requirements:
- Create an engaging, well-structured article of 1000-1500 words
- Use a professional, informative tone
- Include relevant subheadings (H2, H3)
- Write for SEO optimization
- Make it valuable for the target audience
- Include practical insights and actionable advice
- LANGUAGE: ${finalLanguage} (ABSOLUTE REQUIREMENT)
         
         ${userCustomInstructions ? `
         **CUSTOM USER INSTRUCTIONS (HIGHEST PRIORITY):**
         ${userCustomInstructions}
         
         **CRITICAL:** These custom instructions above must be followed precisely throughout the article generation process.
         ` : ''}

         Content Strategy Context:
         ${customer?.strategy_settings ? JSON.stringify(customer.strategy_settings) : 'Focus on creating valuable, authoritative content'}

         Generate only the article content without any preamble or explanations.
         REMEMBER: Write everything in ${finalLanguage}!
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

CRITICAL LANGUAGE REQUIREMENT: You MUST write ALL content in ${finalLanguage}. This is absolutely mandatory.
- Every single word, sentence, and paragraph must be in ${finalLanguage}
- Do not mix languages under any circumstances
- If you cannot write in ${finalLanguage}, clearly state this limitation

Your expertise includes understanding cultural nuances and writing styles appropriate for ${finalLanguage}-speaking audiences.`
              },
              { 
                role: 'user', 
                content: contentPrompt
              }
            ],
            temperature: temperature || 0.7,
            max_tokens: maxTokens || 3000,
          }),
        });

        if (!response.ok) {
          throw new Error(`OpenAI API error: ${response.status}`);
        }

        const aiResponse = await response.json();
        const generatedContent = aiResponse.choices[0].message.content;

        // Create excerpt from first 200 characters
        const excerpt = generatedContent.substring(0, 200).trim() + '...';

        // Insert the new article
        const { data: article, error: articleError } = await supabaseClient
          .from('articles')
          .insert({
            customer_id: customer_id,
            title: preview.suggested_title,
            content: generatedContent,
            excerpt: excerpt,
            status: 'pending',
            workflow_stage: 'awaiting_final_approval',
            channel_name: preview.channel_name,
            video_id: preview.video_id,
          })
          .select()
          .single();

        if (articleError) {
          console.error('Error creating article:', articleError);
          throw new Error('Failed to create article');
        }

        // Update preview status and link to article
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

        generatedArticles.push(article);
        console.log(`Successfully generated article: ${article.title}`);

      } catch (error) {
        console.error(`Error processing preview ${preview.id}:`, error);
        // Continue with other previews even if one fails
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

  } catch (error) {
    console.error('Error in generate-articles function:', error);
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