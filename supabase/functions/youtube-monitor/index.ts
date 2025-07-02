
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
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests FIRST
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
      }
    });
  }

  console.log('🌐 YouTube Monitor function called with method:', req.method);

  try {
    console.log('🚀 YouTube Monitor Edge Function started');
    
    const { customerId, customerEmail, previewMode = false, manual = false, generateFromPreview, previewData, forceLatest = false } = await req.json();

    console.log(`🚀 YouTube monitoring ${previewMode ? 'preview mode' : 'full mode'} triggered for customer ${customerEmail}`);
    console.log(`🔄 Manual trigger: ${manual}, Force latest: ${forceLatest}`);

    // Validate required parameters
    if (!customerId) {
      throw new Error('Customer ID is required');
    }

    // Get customer data with strategy settings
    console.log(`📋 Fetching customer data for ID: ${customerId}`);
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .single();

    if (customerError || !customer) {
      console.error('❌ Customer fetch error:', customerError);
      throw new Error(`Customer not found: ${customerError?.message}`);
    }

    console.log(`✅ Customer found: ${customer.email}`);

    // Log the language setting for debugging
    const language = customer.strategy_settings?.language || 'English';
    console.log(`📝 Content language set to: ${language}`);

    // All customers now get enhancement enabled
    const shouldEnhance = await shouldEnhanceArticle(customerId);
    console.log(`🎯 Customer ${customerEmail} enhancement status: ${shouldEnhance ? 'ENABLED' : 'DISABLED'}`);

    // Fetch YouTube channels for the customer
    console.log(`📺 Fetching YouTube channels for customer: ${customerId}`);
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('customer_id', customerId)
      .eq('active_status', true);

    if (channelsError) {
      console.error('❌ Channels fetch error:', channelsError);
      throw new Error(`Error fetching YouTube channels: ${channelsError.message}`);
    }

    if (!channels || channels.length === 0) {
      console.warn(`⚠️ No active YouTube channels found for customer ${customerEmail}`);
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

    // Check if we have active YouTube API keys
    console.log('🔑 Checking for active YouTube API keys...');
    const { data: apiKeys, error: apiKeysError } = await supabase
      .from('youtube_api_keys')
      .select('id')
      .eq('is_active', true)
      .limit(1);

    if (apiKeysError) {
      console.error('❌ API keys fetch error:', apiKeysError);
      throw new Error(`Error checking YouTube API keys: ${apiKeysError.message}`);
    }

    if (!apiKeys || apiKeys.length === 0) {
      console.error('❌ No active YouTube API keys found');
      throw new Error('No active YouTube API keys found. Please add API keys in Admin Dashboard.');
    }

    console.log('✅ YouTube API keys are available');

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
      console.log(`📝 Generating article from preview ${generateFromPreview}`);
      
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
          throw new Error(`Error inserting article: ${articleError.message}`);
        }

        console.log(`✅ Created article ${article.id}: ${articleResult.title}`);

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
          enhanced: false,
          language: language
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      } catch (error) {
        console.error('❌ Error generating article from preview:', error);
        throw error;
      }
    }

    let articlesCreated = 0;
    let previewsCreated = 0;

    // Process videos based on mode - FORCE FULL ARTICLE MODE when manual=true
    if (previewMode && !manual) {
      // Generate previews only (but not when manually triggered)
      console.log(`📝 Generating previews for ${videos.length} videos`);
      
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
            console.error('❌ Error inserting preview:', insertError);
          } else {
            console.log(`✅ Created preview: ${previewResult.suggested_title}`);
            previewsCreated++;
          }
        } catch (error) {
          console.error(`❌ Error generating preview for video ${video.video_id}:`, error);
        }
      }
    } else {
      // Generate full articles (when manual=true or previewMode=false)
      console.log(`🎯 Generating FULL ARTICLES for ${videos.length} videos (manual trigger: ${manual})`);
      
      for (const video of videos) {
        try {
          console.log(`📝 Generating FULL ARTICLE for video: ${video.title}`);
          
          const articleResult = await generateFullArticle(video, customer, supabase, previewData);
          
          console.log(`💾 DATABASE: Saving article to database...`);
          console.log(`💾 DATABASE: Article data being saved:`);
          console.log(`  - Title: "${articleResult.title}" (${articleResult.title.length} chars)`);
          console.log(`  - Content: ${articleResult.content.length} characters`);
          console.log(`  - Excerpt: "${articleResult.excerpt}" (${articleResult.excerpt.length} chars)`);
          console.log(`  - Video ID: ${video.video_id}`);
          console.log(`  - Channel: ${video.channel_name}`);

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
            console.error('❌ DATABASE ERROR: Failed to insert article:', insertError);
            console.error('❌ Article data that failed to save:', {
              title: articleResult.title,
              contentLength: articleResult.content.length,
              excerptLength: articleResult.excerpt.length
            });
            continue;
          } 

          console.log(`✅ DATABASE SUCCESS: Article saved with ID ${article.id}`);
          console.log(`✅ Created article: "${articleResult.title}" in ${language}`);
          console.log(`📊 Final verification - saved article has:`);
          console.log(`  - Title: ${article.title ? 'YES' : 'NO'} (${article.title?.length || 0} chars)`);
          console.log(`  - Content: ${article.content ? 'YES' : 'NO'} (${article.content?.length || 0} chars)`);
          console.log(`  - Excerpt: ${article.excerpt ? 'YES' : 'NO'} (${article.excerpt?.length || 0} chars)`);
          
          articlesCreated++;

        } catch (error) {
          console.error(`❌ Error generating article for video ${video.video_id}:`, error);
        }
      }
    }

    console.log(`🎉 Monitoring cycle complete. Created ${articlesCreated} articles and ${previewsCreated} previews`);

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
    console.error('❌ Error stack:', error.stack);
    
    return new Response(JSON.stringify({ 
      error: error.message,
      success: false,
      stack: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
