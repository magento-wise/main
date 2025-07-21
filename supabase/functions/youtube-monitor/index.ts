import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0';
import { generateArticlePreview as generatePreviewWithUpdatedPrompt } from './article-generator.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
};

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

// YouTube API helper functions
async function fetchChannelVideos(channelId: string, youtubeApiKey: string) {
  console.log(`📺 Fetching videos for channel: ${channelId}`);
  
  // Get videos from last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const publishedAfter = thirtyDaysAgo.toISOString();

  const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&publishedAfter=${publishedAfter}&type=video&order=date&maxResults=50&key=${youtubeApiKey}`;
  
  const response = await fetch(searchUrl);
  if (!response.ok) {
    throw new Error(`YouTube API error: ${response.status} - ${response.statusText}`);
  }
  
  const data = await response.json();
  console.log(`📺 Found ${data.items?.length || 0} videos for channel ${channelId}`);
  
  // Apply content validation by getting video details and checking duration
  if (data.items && data.items.length > 0) {
    const validatedVideos = await filterValidContent(data.items, youtubeApiKey);
    console.log(`📺 After content validation: ${validatedVideos.length} videos approved for article generation`);
    return validatedVideos;
  }
  
  return data.items || [];
}

async function filterValidContent(videos: any[], youtubeApiKey: string) {
  console.log(`🔍 Applying content validation to ${videos.length} videos`);
  
  // Get YouTube duration settings from database
  const { data: settingsData, error: settingsError } = await supabase
    .from('system_controls')
    .select('setting_key, setting_value')
    .in('setting_key', [
      'youtube_min_duration_seconds',
      'youtube_shorts_max_duration_seconds',
      'youtube_max_duration_seconds',
      'youtube_exclude_shorts'
    ]);

  if (settingsError) {
    console.error('Error fetching duration settings:', settingsError);
    console.log('⚠️ Using default duration settings due to database error');
  }

  // Parse settings with defaults
  const settings = {
    minDuration: 240, // 4 minutes default
    shortsMaxDuration: 60, // 1 minute default  
    maxDuration: 7200, // 2 hours default
    excludeShorts: false // don't exclude shorts by default
  };

  settingsData?.forEach(setting => {
    switch (setting.setting_key) {
      case 'youtube_min_duration_seconds':
        settings.minDuration = parseInt(String(setting.setting_value));
        break;
      case 'youtube_shorts_max_duration_seconds':
        settings.shortsMaxDuration = parseInt(String(setting.setting_value));
        break;
      case 'youtube_max_duration_seconds':
        settings.maxDuration = parseInt(String(setting.setting_value));
        break;
      case 'youtube_exclude_shorts':
        settings.excludeShorts = String(setting.setting_value) === 'true';
        break;
    }
  });

  console.log(`📋 Filtering criteria:`, {
    minDuration: `${Math.floor(settings.minDuration / 60)}m`,
    shortsMaxDuration: `${settings.shortsMaxDuration}s`,
    maxDuration: `${Math.floor(settings.maxDuration / 60)}m`,
    excludeShorts: settings.excludeShorts
  });
  
  // Get video IDs for batch processing
  const videoIds = videos.map(video => video.id.videoId).join(',');
  
  // Get video details including duration
  const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,snippet&id=${videoIds}&key=${youtubeApiKey}`;
  
  try {
    const response = await fetch(detailsUrl);
    if (!response.ok) {
      console.error(`❌ Error fetching video details: ${response.status}`);
      return videos; // Return original videos if we can't filter
    }
    
    const detailsData = await response.json();
    
    const filteredVideos = [];
    const rejectedVideos = [];
    
    for (const video of videos) {
      const videoDetails = detailsData.items?.find((item: any) => item.id === video.id.videoId);
      
      if (videoDetails) {
        const duration = videoDetails.contentDetails.duration;
        const durationInSeconds = parseDuration(duration);
        const durationMinutes = Math.floor(durationInSeconds / 60);
        const durationSeconds = durationInSeconds % 60;
        const durationDisplay = `${durationMinutes}:${durationSeconds.toString().padStart(2, '0')}`;
        
        // Content validation using configurable duration settings
        if (settings.excludeShorts && durationInSeconds < settings.shortsMaxDuration) {
          // Exclude YouTube Shorts entirely if the setting is enabled
          rejectedVideos.push({
            title: video.snippet.title,
            duration: durationDisplay,
            reason: `YouTube Shorts are excluded from processing (exclude shorts setting enabled)`
          });
          console.log(`🚫 REJECTED: YouTube Short "${video.snippet.title}" (${durationDisplay}) - Shorts excluded from processing`);
        } else if (durationInSeconds >= settings.minDuration) {
          // Check maximum duration limit (if configured)
          if (settings.maxDuration > 0 && durationInSeconds > settings.maxDuration) {
            rejectedVideos.push({
              title: video.snippet.title,
              duration: durationDisplay,
              reason: `Video exceeds maximum duration limit of ${Math.floor(settings.maxDuration / 60)} minutes`
            });
            console.log(`🚫 REJECTED: "${video.snippet.title}" (${durationDisplay}) - Exceeds maximum duration limit`);
          } else {
            filteredVideos.push(video);
            console.log(`✅ APPROVED: "${video.snippet.title}" (${durationDisplay}) - Meets duration requirements`);
          }
        } else if (!settings.excludeShorts && durationInSeconds < settings.shortsMaxDuration) {
          rejectedVideos.push({
            title: video.snippet.title,
            duration: durationDisplay,
            reason: `YouTube Shorts cannot be converted to articles - please select a regular video (under ${settings.shortsMaxDuration}s detected)`
          });
          console.log(`🚫 REJECTED: YouTube Short "${video.snippet.title}" (${durationDisplay}) - Shorts not suitable for articles`);
        } else {
          rejectedVideos.push({
            title: video.snippet.title,
            duration: durationDisplay,
            reason: `Video must be at least ${Math.floor(settings.minDuration / 60)} minutes long for quality article generation`
          });
          console.log(`🚫 REJECTED: "${video.snippet.title}" (${durationDisplay}) - Below ${Math.floor(settings.minDuration / 60)}-minute minimum requirement`);
        }
      } else {
        // If we can't get details, include the video to be safe
        filteredVideos.push(video);
        console.log(`⚠️ UNKNOWN: "${video.snippet.title}" - Could not verify duration, including by default`);
      }
    }
    
    // Log filtering summary
    console.log(`📊 Content filtering results:`);
    console.log(`  ✅ Approved videos: ${filteredVideos.length}`);
    console.log(`  🚫 Rejected videos: ${rejectedVideos.length}`);
    if (rejectedVideos.length > 0) {
      console.log(`  📝 Rejection reasons:`);
      rejectedVideos.forEach(rejected => {
        console.log(`    - "${rejected.title}" (${rejected.duration}): ${rejected.reason}`);
      });
      console.log(`  💡 Tip: Optimal video length for best results is ${Math.floor(settings.minDuration / 60)}+ minutes`);
    }
    
    return filteredVideos;
  } catch (error) {
    console.error(`❌ Error applying content validation:`, error);
    return videos; // Return original videos if filtering fails
  }
}

function parseDuration(duration: string): number {
  // Parse ISO 8601 duration format (PT1M30S = 1 minute 30 seconds)
  const matches = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!matches) return 0;
  
  const hours = parseInt(matches[1] || '0', 10);
  const minutes = parseInt(matches[2] || '0', 10);
  const seconds = parseInt(matches[3] || '0', 10);
  
  return hours * 3600 + minutes * 60 + seconds;
}

async function getVideoTranscript(videoId: string) {
  console.log(`📝 Extracting transcript for video: ${videoId}`);
  
  try {
    // Try to get transcript from YouTube's automatic captions
    const captionsUrl = `https://www.youtube.com/api/timedtext?lang=en&v=${videoId}`;
    const response = await fetch(captionsUrl);
    
    if (response.ok) {
      const xmlText = await response.text();
      // Basic XML parsing to extract text content
      const textMatches = xmlText.match(/<text[^>]*>([^<]*)<\/text>/g);
      if (textMatches) {
        const transcript = textMatches
          .map(match => match.replace(/<[^>]*>/g, ''))
          .join(' ')
          .replace(/&amp;/g, '&')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'");
        
        console.log(`📝 Extracted transcript: ${transcript.length} characters`);
        return transcript;
      }
    }
    
    // Fallback: return empty transcript if no captions available
    console.log(`📝 No transcript available for video: ${videoId}`);
    return '';
  } catch (error) {
    console.error(`❌ Error extracting transcript for video ${videoId}:`, error);
    return '';
  }
}


async function checkIfVideoProcessed(videoId: string, customerId: string) {
  console.log(`🔍 Checking if video ${videoId} already processed for customer ${customerId}`);
  
  // Check article_previews first (most relevant)
  const { data: previewsData } = await supabase
    .from('article_previews')
    .select('id')
    .eq('video_id', videoId);
    
  // Check content_queue
  const { data: queueData } = await supabase
    .from('content_queue')
    .select('id')
    .eq('video_id', videoId)
    .eq('client_id', customerId);
    
  // Check articles
  const { data: articlesData } = await supabase
    .from('articles')
    .select('id')
    .eq('video_id', videoId)
    .eq('customer_id', customerId);
    
  const alreadyProcessed = (previewsData && previewsData.length > 0) || 
                           (queueData && queueData.length > 0) || 
                           (articlesData && articlesData.length > 0);
  console.log(`🔍 Video ${videoId} already processed: ${alreadyProcessed}`);
  
  return alreadyProcessed;
}

Deno.serve(async (req) => {
  console.log('🌐 YouTube Monitor function called with method:', req.method);

  if (req.method === 'OPTIONS') {
    console.log('🌐 Handling CORS preflight request');
    return new Response(null, { 
      status: 200,
      headers: corsHeaders
    });
  }

  try {
    console.log('🚀 YouTube Monitor Edge Function started');
    
    const body = await req.json();
    const { userId, userEmail, previewMode = false, manual = false, action, customerId, channelId, forceRefresh, scheduled, trigger } = body;

    console.log(`🚀 YouTube monitoring request:`, { action, userId, userEmail, customerId, channelId, scheduled });

    // Handle different actions
    if (action === 'sync_channels') {
      console.log('🔄 Syncing channels for customer:', customerId);
      
      if (!customerId) {
        throw new Error('Customer ID is required for sync_channels action');
      }
      
      // Get customer channels
      const { data: channels, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('customer_id', customerId)
        .eq('is_active', true);

      if (channelsError) {
        console.error('❌ Failed to fetch channels:', channelsError);
        throw new Error(`Failed to fetch channels: ${channelsError.message}`);
      }

      console.log(`📊 Found ${channels?.length || 0} channels to sync`);

      // Update the last_checked timestamp for all channels
      if (channels && channels.length > 0) {
        const { error: updateError } = await supabase
          .from('youtube_channels')
          .update({ 
            last_checked_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('customer_id', customerId);

        if (updateError) {
          console.error('❌ Failed to update channels:', updateError);
          throw new Error(`Failed to update channels: ${updateError.message}`);
        }
      }

      return new Response(JSON.stringify({
        success: true,
        message: 'Channels synced successfully',
        channelsProcessed: channels?.length || 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'full_sync') {
      console.log('🚀 YouTube monitoring full mode triggered');
      
      // Get customer ID from user ID if not provided
      let targetCustomerId = customerId;
      let targetUserId = userId;
      
      if (!targetCustomerId && userId) {
        const { data: customer, error: customerError } = await supabase
          .from('customers')
          .select('id')
          .eq('user_id', userId)
          .single();

        if (customerError || !customer) {
          console.error('❌ Failed to get customer for user:', userId, customerError);
          throw new Error('Customer not found for user');
        }
        targetCustomerId = customer.id;
      } else if (!targetUserId && customerId) {
        const { data: customer, error: customerError } = await supabase
          .from('customers')
          .select('user_id')
          .eq('id', customerId)
          .single();

        if (customerError || !customer) {
          console.error('❌ Failed to get user for customer:', customerId, customerError);
          throw new Error('User not found for customer');
        }
        targetUserId = customer.user_id;
      }

      if (!targetCustomerId || !targetUserId) {
        throw new Error('Customer ID and User ID are required for full sync');
      }

      // Get system YouTube API key
      const youtubeApiKey = Deno.env.get('YOUTUBE_API_KEY');
      if (!youtubeApiKey) {
        throw new Error('System YouTube API key not configured');
      }

      // Get customer channels
      const { data: channels, error: channelsError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('customer_id', targetCustomerId)
        .eq('is_active', true);

      if (channelsError) {
        console.error('❌ Failed to fetch channels:', channelsError);
        throw new Error(`Failed to fetch channels: ${channelsError.message}`);
      }

      console.log(`📊 Processing ${channels?.length || 0} channels for full sync`);

      if (!channels || channels.length === 0) {
        return new Response(JSON.stringify({
          success: true,
          message: 'No active channels to sync',
          channelsProcessed: 0,
          totalChannels: 0
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      let totalPreviewsCreated = 0;
      let processedChannels = 0;

      // Process each channel for new videos
      for (const channel of channels) {
        try {
          console.log(`📺 Processing channel: ${channel.channel_name}`);
          
          // Fetch new videos from this channel
          const videos = await fetchChannelVideos(channel.channel_id, youtubeApiKey);
          
          // Filter out videos we already have
          const existingVideoIds = new Set();
          const { data: existingPreviews } = await supabase
            .from('article_previews')
            .select('video_id')
            .eq('customer_id', targetCustomerId);
          
          if (existingPreviews) {
            existingPreviews.forEach(p => existingVideoIds.add(p.video_id));
          }
          
          const newVideos = videos.filter(video => !existingVideoIds.has(video.id.videoId));
          console.log(`📺 Found ${newVideos.length} new videos for ${channel.channel_name}`);
          
          // Generate previews for new videos
          for (const video of newVideos) {
            try {
              const preview = await generatePreviewWithUpdatedPrompt(
                video, 
                channel, 
                targetCustomerId, 
                targetUserId,
                supabase
              );
              
              if (preview) {
                totalPreviewsCreated++;
              }
            } catch (previewError: any) {
              console.error(`❌ Error generating preview for video ${video.id.videoId}:`, previewError);
              continue;
            }
          }
          
          // Update channel timestamp
          await supabase
            .from('youtube_channels')
            .update({ 
              last_checked_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('id', channel.id);
          
          processedChannels++;
          
        } catch (channelError: any) {
          console.error(`❌ Error processing channel ${channel.channel_name}:`, channelError);
          continue;
        }
      }

      return new Response(JSON.stringify({
        success: true,
        message: `Full sync completed: ${totalPreviewsCreated} new previews created from ${processedChannels} channels`,
        channelsProcessed: processedChannels,
        totalChannels: channels.length,
        previewsCreated: totalPreviewsCreated
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Handle scheduled monitoring
    if (scheduled) {
      console.log('⏰ Scheduled monitoring triggered');
      return new Response(JSON.stringify({
        success: true,
        message: 'Scheduled monitoring completed'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Original functionality - requires userId
    if (!userId) {
      throw new Error('User ID is required for content monitoring');
    }

    console.log(`🚀 YouTube monitoring ${previewMode ? 'preview mode' : 'full mode'} triggered for user ${userEmail}`);

    // Get system YouTube API key
    const youtubeApiKey = Deno.env.get('YOUTUBE_API_KEY');
    if (!youtubeApiKey) {
      throw new Error('System YouTube API key not configured');
    }
    
    // Get OpenAI API key - check user keys first, then owner config
    let openaiApiKey = null;
    
    // First try to get user's personal API key
    const { data: userApiKey } = await supabase
      .from('user_api_keys')
      .select('api_key')
      .eq('user_id', userId)
      .eq('api_provider', 'openai')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (userApiKey) {
      openaiApiKey = userApiKey.api_key;
      console.log(`🔑 Using user's personal OpenAI API key`);
    } else {
      // Fallback to owner config for testing
      const { data: ownerConfig, error: configError } = await supabase
        .from('owner_config')
        .select('openai_api_key')
        .single();

      if (configError || !ownerConfig?.openai_api_key) {
        throw new Error('No OpenAI API key found. Please add your OpenAI API key in AI Tools settings or contact support.');
      }
      
      openaiApiKey = ownerConfig.openai_api_key;
      console.log(`🔑 Using owner's fallback OpenAI API key for testing`);
    }

    // Get user's customer record first
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id')
      .eq('user_id', userId)
      .single();

    if (customerError || !customer) {
      throw new Error(`Customer not found: ${customerError?.message || 'No customer record'}`);
    }

    // Get user's active YouTube channels and channels needing retry
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select(`
        *,
        monitoring_status,
        last_monitoring_error,
        next_retry_at,
        retry_attempts
      `)
      .eq('customer_id', customer.id)
      .or('active_status.eq.true,and(monitoring_status.eq.error,next_retry_at.lte.' + new Date().toISOString() + ')');

    if (channelsError) {
      throw new Error(`Error fetching channels: ${channelsError.message}`);
    }

    // Separate active channels from retry channels
    const activeChannels = channels?.filter(ch => ch.active_status && ch.monitoring_status !== 'error') || [];
    const retryChannels = channels?.filter(ch => ch.monitoring_status === 'error' && ch.next_retry_at && new Date(ch.next_retry_at) <= new Date()) || [];
    
    console.log(`📊 Channel status: ${activeChannels.length} active, ${retryChannels.length} pending retry`);

    if (activeChannels.length === 0 && retryChannels.length === 0) {
      console.log('📺 No active channels or retry channels found for user');
      return new Response(JSON.stringify({
        success: true,
        message: 'No channels to monitor',
        previewsCreated: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const allChannelsToProcess = [...activeChannels, ...retryChannels];

    // Get user's brand strategy (we already have customer data)
    const { data: customerStrategy } = await supabase
      .from('customers')
      .select('strategy_settings')
      .eq('id', customer.id)
      .single();

    const userStrategy = customerStrategy?.strategy_settings || null;
    console.log(`🎯 User strategy loaded: ${userStrategy ? 'Available' : 'Not available'}`);

    let totalPreviewsCreated = 0;

    // Process each channel
    for (const channel of allChannelsToProcess) {
      const isRetryChannel = retryChannels.includes(channel);
      if (isRetryChannel) {
        console.log(`🔄 Retrying channel: ${channel.channel_name} (attempt ${(channel.retry_attempts || 0) + 1})`);
      }
      
      try {
        console.log(`📺 Processing channel: ${channel.channel_name} (${channel.channel_id})`);
        
        // Fetch recent videos from this channel
        const videos = await fetchChannelVideos(channel.channel_id, youtubeApiKey);
        
        for (const video of videos) {
          try {
            const videoId = video.id.videoId;
            
            // Check if this video has already been processed
            const alreadyProcessed = await checkIfVideoProcessed(videoId, customer.id);
            if (alreadyProcessed) {
              console.log(`⏭️ Skipping already processed video: ${video.snippet.title}`);
              continue;
            }

            console.log(`📝 Processing new video: ${video.snippet.title}`);
            
            // Get video duration for display
            let videoDuration = null;
            try {
              const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${videoId}&key=${youtubeApiKey}`;
              const durationResponse = await fetch(detailsUrl);
              if (durationResponse.ok) {
                const durationData = await durationResponse.json();
                const videoDetails = durationData.items?.[0];
                if (videoDetails) {
                  const duration = videoDetails.contentDetails.duration;
                  const durationInSeconds = parseDuration(duration);
                  const durationMinutes = Math.floor(durationInSeconds / 60);
                  const durationSeconds = durationInSeconds % 60;
                  videoDuration = `${durationMinutes}:${durationSeconds.toString().padStart(2, '0')}`;
                }
              }
            } catch (error) {
              console.log(`⚠️ Could not fetch duration for video ${videoId}:`, error);
            }
            
            // Extract transcript
            const transcript = await getVideoTranscript(videoId);
            
            // Generate article preview using the updated prompt system
            const videoData = {
              title: video.snippet.title,
              channel_name: channel.channel_name,
              video_url: `https://www.youtube.com/watch?v=${videoId}`,
              transcript: transcript,
              views: 0, // Default since we don't have view count from the API call
              duration: null
            };
            
            const customerData = {
              user_id: userId,
              id: customer.id,
              strategy_settings: userStrategy,
              company: 'the company', // Default value
              wordpress_url: null
            };
            
            const preview = await generatePreviewWithUpdatedPrompt(videoData, customerData, supabase);
            
            // Record AI service usage for article preview generation
            const { error: usageError } = await supabase
              .from('ai_service_usage')
              .insert({
                user_id: userId,
                customer_id: customer.id,
                service_name: 'GPT-4',
                usage_type: 'article_preview_generation',
                content_type: 'article_preview',
                content_id: videoId,
                tokens_consumed: 500, // Estimated tokens for preview generation
                cost_usd: 0.015, // ~500 tokens * $0.03/1K tokens
                metadata: {
                  video_id: videoId,
                  video_title: video.snippet.title,
                  channel_name: channel.channel_name,
                  preview_title: preview.suggested_title,
                  model_used: 'gpt-4.1-2025-04-14'
                }
              });

            if (usageError) {
              console.error(`❌ Error recording AI usage for video ${videoId}:`, usageError);
            } else {
              console.log(`📊 Recorded AI usage for preview generation: ${preview.suggested_title}`);
            }
            
            // Store in article_previews table with proper security
            const { error: insertError } = await supabase
              .from('article_previews')
              .insert({
                user_id: userId, // This will be validated by RLS policy
                customer_id: customer.id, // Add customer_id to fix the previous error
                video_id: videoId,
                video_title: video.snippet.title,
                video_url: `https://www.youtube.com/watch?v=${videoId}`,
                channel_name: channel.channel_name,
                suggested_title: preview.suggested_title,
                summary: preview.summary,
                strategic_value: preview.strategic_value,
                strategic_fit: preview.strategic_fit,
                status: 'pending',
                video_duration: videoDuration
              });

            if (insertError) {
              console.error(`❌ Error inserting preview for video ${videoId}:`, insertError);
            } else {
              console.log(`✅ Created preview for: ${preview.suggested_title}`);
              totalPreviewsCreated++;
            }
            
          } catch (videoError) {
            console.error(`❌ Error processing video ${video.id.videoId}:`, videoError);
            continue; // Continue with next video
          }
        }
        
        // Channel processed successfully - call success handler
        if (isRetryChannel || channel.monitoring_status === 'error') {
          console.log(`✅ Channel ${channel.channel_name} monitoring restored`);
          await supabase.rpc('handle_monitoring_success', {
            p_channel_id: channel.channel_id,
            p_customer_id: customer.id
          });
        }
        
      } catch (channelError: any) {
        console.error(`❌ Error processing channel ${channel.channel_name}:`, channelError);
        
        // Handle monitoring failure with retry policy
        const errorMessage = channelError.message || 'Unknown monitoring error';
        console.log(`🚨 Calling handle_monitoring_failure for ${channel.channel_name}: ${errorMessage}`);
        
        await supabase.rpc('handle_monitoring_failure', {
          p_channel_id: channel.channel_id,
          p_customer_id: customer.id,
          p_error_message: errorMessage
        });

        // Check if we should send an alert
        const { data: shouldAlert } = await supabase.rpc('should_send_error_alert', {
          p_channel_id: channel.channel_id,
          p_customer_id: customer.id
        });

        if (shouldAlert) {
          console.log(`📧 Sending error alert for channel ${channel.channel_name}`);
          // Create notification for the user
          await supabase
            .from('notifications')
            .insert({
              user_id: userId,
              customer_id: customer.id,
              type: 'monitoring_error',
              title: 'Channel Monitoring Error',
              message: `Monitoring failed for channel "${channel.channel_name}": ${errorMessage}. Automatic retries are in progress.`,
              data: {
                channel_id: channel.channel_id,
                channel_name: channel.channel_name,
                error_message: errorMessage,
                retry_attempts: (channel.retry_attempts || 0) + 1
              }
            });

          // Update the alert sent timestamp
          await supabase
            .from('youtube_channels')
            .update({ last_error_alert_sent_at: new Date().toISOString() })
            .eq('channel_id', channel.channel_id)
            .eq('customer_id', customer.id);
        }
        
        continue; // Continue with next channel
      }
    }

    console.log(`✅ Article preview generation complete. Created ${totalPreviewsCreated} previews.`);

    return new Response(JSON.stringify({
      success: true,
      message: `Generated ${totalPreviewsCreated} article previews`,
      previewsCreated: totalPreviewsCreated,
      channelsProcessed: channels.length,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ YouTube monitor error:', error);
    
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