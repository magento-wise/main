import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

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
    console.log('🚀 Approve Preview Standalone Function called');
    
    const { previewId, feedback } = await req.json();

    if (!previewId) {
      throw new Error('Preview ID is required');
    }

    // Initialize Supabase client with service role key for full access
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log(`📝 Approving preview: ${previewId}`);

    // Step 1: Get the preview data
    const { data: preview, error: previewError } = await supabase
      .from('article_previews')
      .select('*')
      .eq('id', previewId)
      .single();

    if (previewError || !preview) {
      console.error('❌ Preview not found:', previewError);
      throw new Error(`Preview with id ${previewId} not found`);
    }

    console.log('✅ Preview found:', preview.suggested_title);

    // Step 2: Update preview status to approved
    const { error: updateError } = await supabase
      .from('article_previews')
      .update({
        status: 'approved',
        approved_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...(feedback && { client_feedback: feedback })
      })
      .eq('id', previewId);

    if (updateError) {
      console.error('❌ Error updating preview status:', updateError);
      throw new Error(`Failed to update preview status: ${updateError.message}`);
    }

    console.log('✅ Preview status updated to approved');

    // Step 3: Create article record directly (bypassing customers table)
    const { data: article, error: articleError } = await supabase
      .from('articles')
      .insert({
        customer_id: preview.user_id, // Use user_id as customer_id to avoid customers table dependency
        title: preview.suggested_title,
        excerpt: preview.summary,
        content: null, // Will be generated later
        status: 'queued',
        workflow_stage: 'queued_for_generation',
        channel_name: preview.channel_name,
        video_id: preview.video_id,
        preview_id: previewId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (articleError) {
      console.error('❌ Error creating article:', articleError);
      // Don't throw here - the preview is already approved
      console.log('⚠️ Article creation failed, but preview is approved');
    } else {
      console.log('✅ Article created successfully:', article.id);

      // Step 4: Link the article back to the preview
      const { error: linkError } = await supabase
        .from('article_previews')
        .update({ article_id: article.id })
        .eq('id', previewId);

      if (linkError) {
        console.error('❌ Error linking article to preview:', linkError);
      } else {
        console.log('✅ Article linked to preview successfully');
      }

      // Step 5: Trigger article content generation with improved error handling
      try {
        console.log('🔄 Starting article generation process...');
        
        // Get user's strategy settings from customers table
        const { data: customer, error: customerError } = await supabase
          .from('customers')
          .select('strategy_settings, brand_settings')
          .eq('user_id', preview.user_id)
          .single();

        let userSettings = {};
        if (customer && !customerError) {
          userSettings = {
            ...customer.strategy_settings,
            ...customer.brand_settings
          };
        }

        console.log('📋 User settings loaded:', Object.keys(userSettings).length > 0 ? 'Yes' : 'No');

        // Prepare transcript and preview data
        const transcript = `Video Title: ${preview.video_title || 'N/A'}
Channel: ${preview.channel_name || 'N/A'}
Summary: ${preview.summary}
Strategic Value: ${preview.strategic_value}`;

        const previewData = {
          title: preview.suggested_title,
          summary: preview.summary,
          strategicValue: preview.strategic_value,
          videoTitle: preview.video_title,
          channelName: preview.channel_name
        };

        console.log('🛡️ Attempting hierarchical prompt generation...');

        // Try hierarchical prompt generation with fallback
        let finalPrompt = '';
        let promptGenerationSuccess = false;

        try {
          // Call the hierarchical prompt generation with enforcement
          const { data: promptResult, error: promptError } = await supabase.functions.invoke('generate-hierarchical-prompt', {
            body: {
              userSettings: userSettings,
              transcript: transcript,
              previewData: previewData,
              enforceHierarchical: true,
              blockHardcoded: true
            }
          });

          if (promptError) {
            console.error('❌ Hierarchical prompt generation failed:', promptError);
            throw new Error(`Prompt generation failed: ${promptError.message}`);
          }

          if (!promptResult?.success) {
            console.error('❌ Hierarchical prompt generation returned failure:', promptResult);
            throw new Error('Prompt generation returned failure status');
          }

          if (!promptResult.isEnforced) {
            console.error('❌ Prompt was not properly enforced');
            throw new Error('Prompt enforcement failed');
          }

          finalPrompt = promptResult.prompt;
          promptGenerationSuccess = true;
          console.log('✅ Hierarchical prompt generated successfully');
          console.log('📝 Prompt length:', finalPrompt.length);

        } catch (promptError) {
          console.error('❌ Hierarchical prompt generation failed, using fallback:', promptError);
          
          // Fallback: Create a simple but effective prompt
          finalPrompt = `Create a comprehensive article based on the following information:

TITLE: ${preview.suggested_title}
SUMMARY: ${preview.summary}
STRATEGIC VALUE: ${preview.strategic_value}
SOURCE: ${preview.video_title} from ${preview.channel_name}

Please provide the article in this exact format:
TITLE: [Your optimized title]
EXCERPT: [2-3 sentence compelling summary]
CONTENT: [Full article content with actionable insights and value]`;

          console.log('⚠️ Using fallback prompt (length:', finalPrompt.length, ')');
        }

        // Step 6: Generate article content
        console.log('🤖 Starting article content generation...');
        
        const { data: generationResult, error: generationError } = await supabase.functions.invoke('generate-articles', {
          body: {
            prompt: finalPrompt,
            maxTokens: 3000,
            temperature: 0.7,
            language: 'English',
            isFullArticle: true,
            userId: preview.user_id,
            customerId: preview.user_id,
            contentId: article.id,
            videoData: {
              title: preview.video_title,
              url: preview.video_url,
              channel: preview.channel_name
            }
          }
        });

        if (generationError) {
          console.error('❌ Error generating article content:', generationError);
          throw new Error(`Article generation failed: ${generationError.message}`);
        }

        if (!generationResult?.success) {
          console.error('❌ Article generation returned failure:', generationResult);
          throw new Error('Article generation returned failure status');
        }

        if (!generationResult?.content) {
          console.error('❌ No content generated:', generationResult);
          throw new Error('No content was generated');
        }

        // Parse and update the article with generated content
        const content = generationResult.content;
        let title = preview.suggested_title;
        let excerpt = preview.summary;
        let articleContent = content;

        // Try to extract structured content if present
        const titleMatch = content.match(/TITLE:\s*(.+?)(?:\n|EXCERPT:|$)/i);
        const excerptMatch = content.match(/EXCERPT:\s*(.+?)(?:\n|CONTENT:|$)/i);
        const contentMatch = content.match(/CONTENT:\s*([\s\S]+?)$/i);

        if (titleMatch) title = titleMatch[1].trim();
        if (excerptMatch) excerpt = excerptMatch[1].trim();
        if (contentMatch) articleContent = contentMatch[1].trim();

        console.log('✅ Content parsed successfully');
        console.log('📝 Title length:', title.length);
        console.log('📝 Excerpt length:', excerpt.length);
        console.log('📝 Content length:', articleContent.length);

        // Update the article with generated content
        const { error: contentUpdateError } = await supabase
          .from('articles')
          .update({
            title: title,
            excerpt: excerpt,
            content: articleContent,
            status: 'pending',
            workflow_stage: 'awaiting_final_approval',
            updated_at: new Date().toISOString()
          })
          .eq('id', article.id);

        if (contentUpdateError) {
          console.error('❌ Error updating article with generated content:', contentUpdateError);
          throw new Error(`Failed to update article content: ${contentUpdateError.message}`);
        }

        console.log('✅ Article content generated and updated successfully');
        console.log('📋 Article now in "awaiting_final_approval" stage');
            
        // Step 7: Trigger automatic banner generation for the article (optional)
        try {
          console.log('🎨 Starting automatic banner generation for article:', article.id);
          
          // Check if user has banner settings and auto-generation enabled
          const { data: bannerSettings } = await supabase
            .from('user_banner_settings')
            .select('*')
            .eq('user_id', preview.user_id)
            .maybeSingle();

          const { data: customer } = await supabase
            .from('customers')
            .select('brand_settings')
            .eq('user_id', preview.user_id)
            .maybeSingle();

          const brandSettings = customer?.brand_settings as any;
          const autoGenerateBanners = brandSettings?.auto_generate_banners !== false;
          const hasOpenAIKey = brandSettings?.ai_integrations?.find(
            (integration: any) => integration.type === 'openai'
          )?.apiKey;

          if (bannerSettings && autoGenerateBanners && hasOpenAIKey) {
            console.log('✅ Banner generation conditions met, generating banner...');
            
            // Call banner generation service
            const bannerResponse = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/generate-article-banner`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                articleId: article.id,
                userId: preview.user_id,
                articleData: {
                  title: title,
                  content: articleContent,
                  excerpt: excerpt,
                  category: 'general'
                }
              })
            });

            if (bannerResponse.ok) {
              const bannerResult = await bannerResponse.json();
              if (bannerResult.success) {
                console.log('✅ Banner generated successfully:', bannerResult.bannerUrl);
              } else {
                console.log('⚠️ Banner generation failed:', bannerResult.error);
              }
            } else {
              console.log('⚠️ Banner generation service unavailable');
            }
          } else {
            console.log('ℹ️ Banner generation skipped - conditions not met');
            console.log('- Has banner settings:', !!bannerSettings);
            console.log('- Auto-generation enabled:', autoGenerateBanners);
            console.log('- Has OpenAI key:', !!hasOpenAIKey);
          }
        } catch (bannerError) {
          console.error('❌ Error in banner generation:', bannerError);
          // Don't fail the approval process if banner generation fails
        }

      } catch (generationError) {
        console.error('❌ Error in article generation process:', generationError);
        
        // Update article status to indicate generation failed
        await supabase
          .from('articles')
          .update({
            status: 'error',
            workflow_stage: 'generation_failed',
            updated_at: new Date().toISOString()
          })
          .eq('id', article.id);
        
        // Return success for preview approval but indicate generation failed
        return new Response(JSON.stringify({
          success: true,
          message: 'Preview approved successfully (manual processing - function call failed)',
          previewId: previewId,
          articleId: article?.id || null,
          generationError: generationError.message
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response(JSON.stringify({
      success: true,
      message: 'Preview approved successfully',
      previewId: previewId,
      articleId: article?.id || null
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ Approve Preview Standalone function error:', error);
    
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