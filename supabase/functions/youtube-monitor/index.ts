
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { VideoData, CustomerData } from './types.ts';
import { generateArticlePreview, generateFullArticle } from './article-generator.ts';
import { shouldEnhanceArticle, enhanceArticleWithClaude } from './claude-enhancer.ts';
import { addProgressEvent } from './progress-tracker.ts';
import { fetchVideoTranscripts } from './data-fetchers.ts';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { customerId, customerEmail, previewMode = false, manual = false, generateFromPreview, previewData, forceLatest = false } = await req.json();

    console.log(`🚀 YouTube monitoring ${previewMode ? 'preview mode' : 'full mode'} triggered for customer ${customerEmail}`);
    console.log(`🔄 Manual trigger: ${manual}, Force latest: ${forceLatest}`);

    // Get customer data with strategy settings
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .single();

    if (customerError || !customer) {
      throw new Error(`Customer not found: ${customerError?.message}`);
    }

    // Log the language setting for debugging
    const language = customer.strategy_settings?.language || 'English';
    console.log(`📝 Content language set to: ${language}`);

    // All customers now get enhancement enabled
    const shouldEnhance = await shouldEnhanceArticle(customerId);
    console.log(`🎯 Customer ${customerEmail} enhancement status: ${shouldEnhance ? 'ENABLED' : 'DISABLED'} (should be enabled for all)`);

    // Fetch YouTube channels for the customer
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('customer_id', customerId)
      .eq('active_status', true);

    if (channelsError) {
      throw new Error(`Error fetching YouTube channels: ${channelsError.message}`);
    }

    if (!channels || channels.length === 0) {
      console.warn(`No active YouTube channels found for customer ${customerEmail}. Skipping.`);
      return new Response(JSON.stringify({
        success: true,
        message: 'No active YouTube channels found. Please add some channels first.',
        articlesCreated: 0,
        previewsCreated: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log(`📺 Found ${channels.length} active channels for processing`);

    let videos: VideoData[] = [];
    for (const channel of channels) {
      try {
        console.log(`🎬 Processing channel: ${channel.channel_name} (${channel.channel_id})`);
        const channelVideos = await fetchVideoTranscripts(channel.channel_id, supabase, forceLatest);
        videos = videos.concat(channelVideos);
        console.log(`📹 Got ${channelVideos.length} videos from ${channel.channel_name}`);
      } catch (error) {
        console.error(`❌ Error fetching videos for channel ${channel.channel_name}:`, error);
        // Continue with other channels instead of failing completely
        continue;
      }
    }

    console.log(`🎬 Total videos found across all channels: ${videos.length}`);

    if (generateFromPreview) {
      // Generate article from approved preview
      const { data: preview, error: previewError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('id', generateFromPreview)
        .single();

      if (previewError || !preview) {
        throw new Error(`Preview not found: ${previewError?.message}`);
      }

      const videoData = videos.find(v => v.video_id === preview.video_id);
      if (!videoData) {
        throw new Error(`Video data not found for preview ${generateFromPreview}`);
      }

      try {
        console.log(`📝 Generating article from preview ${generateFromPreview}`);
        
        // Add progress event: AI processing started
        await addProgressEvent(generateFromPreview, customerId, 'ai_processing', 50, supabase, {
          stage: 'article_generation',
          preview_id: generateFromPreview
        });

        const articleResult = await generateFullArticle(videoData, customer, supabase, preview);

        const { data: article, error: articleError } = await supabase
          .from('articles')
          .insert({
            customer_id: customerId,
            title: articleResult.title,
            content: articleResult.content,
            excerpt: articleResult.excerpt,
            video_id: videoData.video_id,
            channel_name: videoData.channel_name,
            status: 'pending'
          })
          .select()
          .single();

        if (articleError) {
          // Add error progress event
          await addProgressEvent(generateFromPreview, customerId, 'error', 0, supabase, {
            error: articleError.message,
            stage: 'article_creation'
          });
          throw new Error(`Error inserting article: ${articleError.message}`);
        }

        console.log(`✅ Created article ${article.id}: ${articleResult.title}`);

        // FORCE Enhancement for ALL Articles - This is the critical fix
        console.log(`🎨 FORCING Claude enhancement for article ${article.id} (enhancement enabled for ALL customers)`);
        
        // Add progress event: Enhancement started
        await addProgressEvent(article.id, customerId, 'enhancement_started', 75, supabase, {
          stage: 'enhancement',
          service: 'claude'
        });
        
        const enhancementResult = await enhanceArticleWithClaude(
          article.id,
          articleResult.title,
          articleResult.content,
          customer,
          supabase
        );

        if (enhancementResult) {
          console.log(`✅ Article ${article.id} enhanced successfully with Claude`);
        } else {
          console.log(`⚠️ Article ${article.id} enhancement FAILED - keeping original content`);
        }

        // Add completion progress event
        await addProgressEvent(article.id, customerId, 'completed', 100, supabase, {
          stage: 'completed',
          enhanced: !!enhancementResult,
          word_count: articleResult.content.split(' ').length
        });

        // Update the preview with the article ID
        const { error: updateError } = await supabase
          .from('article_previews')
          .update({ article_id: article.id })
          .eq('id', generateFromPreview);

        if (updateError) {
          console.error('❌ Error updating article_previews:', updateError);
        }

        return new Response(JSON.stringify({
          success: true,
          articleId: article.id,
          enhanced: !!enhancementResult,
          language: language
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      } catch (error) {
        console.error('❌ Error generating article from preview:', error);
        
        // Add error progress event
        await addProgressEvent(generateFromPreview, customerId, 'error', 0, supabase, {
          error: error.message,
          stage: 'generation_failed'
        });
        
        throw error;
      }
    }

    let articlesCreated = 0;
    let previewsCreated = 0;

    // Process videos based on mode
    if (previewMode) {
      // Generate previews only
      for (const video of videos) {
        try {
          console.log(`📝 Generating preview for: ${video.title}`);
          const previewResult = await generateArticlePreview(video, customer, supabase);
          
          const { error: insertError } = await supabase
            .from('article_previews')
            .insert({
              customer_id: customerId,
              video_id: video.video_id,
              channel_name: video.channel_name,
              video_title: video.title,
              video_url: video.video_url,
              suggested_title: previewResult.suggested_title,
              summary: previewResult.summary,
              strategic_value: previewResult.strategic_value,
              strategic_fit: previewResult.strategic_fit,
              status: 'pending'
            });

          if (insertError) {
            console.error('Error inserting preview:', insertError);
          } else {
            console.log(`✅ Created preview: ${previewResult.suggested_title} for customer ${customerEmail}`);
            previewsCreated++;
          }
        } catch (error) {
          console.error(`❌ Error generating preview for video ${video.video_id}:`, error);
        }
      }
    } else {
      // Generate full articles
      for (const video of videos) {
        try {
          console.log(`📝 Generating article for video: ${video.title}`);
          
          // Create a temporary article ID for progress tracking
          const tempArticleId = crypto.randomUUID();
          
          // Add progress event: Transcript extracted
          await addProgressEvent(tempArticleId, customerId, 'transcript_extracted', 20, supabase, {
            video_id: video.video_id,
            video_title: video.title
          });

          // Add progress event: AI processing
          await addProgressEvent(tempArticleId, customerId, 'ai_processing', 50, supabase, {
            stage: 'article_generation'
          });

          const articleResult = await generateFullArticle(video, customer, supabase, previewData);
          
          const { data: article, error: insertError } = await supabase
            .from('articles')
            .insert({
              customer_id: customerId,
              title: articleResult.title,
              content: articleResult.content,
              excerpt: articleResult.excerpt,
              video_id: video.video_id,
              channel_name: video.channel_name,
              status: 'pending'
            })
            .select()
            .single();

          if (insertError) {
            console.error('❌ Error inserting article:', insertError);
            
            // Add error progress event
            await addProgressEvent(tempArticleId, customerId, 'error', 0, supabase, {
              error: insertError.message,
              stage: 'article_creation'
            });
            
            continue;
          } 

          console.log(`✅ Created article ${article.id}: ${articleResult.title} for customer ${customerEmail} in ${language}`);
          articlesCreated++;

          // FORCE Enhancement for ALL Articles - This is the critical fix
          console.log(`🎨 FORCING Claude enhancement for article ${article.id} (enhancement enabled for ALL customers)`);
          
          // Add progress event: Enhancement started
          await addProgressEvent(article.id, customerId, 'enhancement_started', 75, supabase, {
            stage: 'enhancement',
            service: 'claude'
          });
          
          const enhancementResult = await enhanceArticleWithClaude(
            article.id,
            articleResult.title,
            articleResult.content,
            customer,
            supabase
          );

          if (enhancementResult) {
            console.log(`✅ Article ${article.id} enhanced successfully with Claude`);
          } else {
            console.log(`⚠️ Article ${article.id} enhancement FAILED - keeping original GPT content`);
          }

          // Add completion progress event
          await addProgressEvent(article.id, customerId, 'completed', 100, supabase, {
            stage: 'completed',
            enhanced: !!enhancementResult,
            word_count: articleResult.content.split(' ').length
          });

        } catch (error) {
          console.error(`❌ Error generating article for video ${video.video_id}:`, error);
        }
      }
    }

    console.log(`🎉 ${previewMode ? 'preview' : 'article'} monitoring cycle complete for customer ${customerEmail}. Created ${articlesCreated} articles and ${previewsCreated} previews`);

    return new Response(JSON.stringify({
      success: true,
      articlesCreated,
      previewsCreated,
      enhanced: shouldEnhance,
      language: language,
      videosProcessed: videos.length,
      channelsProcessed: channels.length
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ YouTube monitor error:', error);
    return new Response(JSON.stringify({ 
      error: error.message,
      success: false 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
