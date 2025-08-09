import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { YouTubeApiManager } from './youtube-api-manager.ts'
import { generateArticlePreview } from './article-generator.ts'
import { YouTubeMonitorErrorHandler } from './error-handler.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Duration filtering helper functions
function parseDuration(duration: string): number {
  const matches = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!matches) return 0;
  
  const hours = parseInt(matches[1] || '0', 10);
  const minutes = parseInt(matches[2] || '0', 10);
  const seconds = parseInt(matches[3] || '0', 10);
  
  return hours * 3600 + minutes * 60 + seconds;
}

async function getDurationSettings(supabase: any) {
  try {
    // First try to get from youtube_duration_settings table
    const { data: durationSettings, error: durationError } = await supabase
      .from('youtube_duration_settings')
      .select('*')
      .limit(1)
      .single();

    if (durationSettings && !durationError) {
      console.log(`🔧 Duration settings from youtube_duration_settings table:`, {
        minDuration: durationSettings.min_duration_seconds,
        maxDuration: durationSettings.max_duration_seconds,
        excludeShorts: durationSettings.exclude_shorts,
        shortsMaxDuration: durationSettings.shorts_max_duration_seconds
      });
      
      return {
        minDuration: durationSettings.min_duration_seconds,
        maxDuration: durationSettings.max_duration_seconds,
        excludeShorts: durationSettings.exclude_shorts,
        shortsMaxDuration: durationSettings.shorts_max_duration_seconds
      };
    }

    // Fallback to system_controls table
    const { data: systemControls, error: controlsError } = await supabase
      .from('system_controls')
      .select('setting_key, setting_value')
      .in('setting_key', [
        'youtube_min_duration_seconds',
        'youtube_shorts_max_duration_seconds',
        'youtube_max_duration_seconds',
        'youtube_exclude_shorts'
      ]);

    if (systemControls && !controlsError) {
      const settingsMap: any = {};
      systemControls.forEach(item => {
        if (item.setting_key === 'youtube_exclude_shorts') {
          settingsMap[item.setting_key] = String(item.setting_value) === 'true';
        } else {
          settingsMap[item.setting_key] = parseInt(String(item.setting_value));
        }
      });

      console.log(`🔧 Duration settings from system_controls table:`, {
        minDuration: settingsMap.youtube_min_duration_seconds || 480,
        maxDuration: settingsMap.youtube_max_duration_seconds || 7200,
        excludeShorts: settingsMap.youtube_exclude_shorts || false,
        shortsMaxDuration: settingsMap.youtube_shorts_max_duration_seconds || 60
      });

      return {
        minDuration: settingsMap.youtube_min_duration_seconds || 480,
        maxDuration: settingsMap.youtube_max_duration_seconds || 7200,
        excludeShorts: settingsMap.youtube_exclude_shorts || false,
        shortsMaxDuration: settingsMap.youtube_shorts_max_duration_seconds || 60
      };
    }

    // Default fallback
    return {
      minDuration: 480, // 8 minutes
      maxDuration: 7200, // 2 hours
      excludeShorts: false,
      shortsMaxDuration: 60
    };
  } catch (error) {
    console.error('Error loading duration settings:', error);
    // Default fallback
    return {
      minDuration: 480, // 8 minutes
      maxDuration: 7200, // 2 hours
      excludeShorts: false,
      shortsMaxDuration: 60
    };
  }
}

async function filterVideosByDuration(videos: any[], durationSettings: any, supabase: any) {
  const filteredVideos = [];
  const rejectedVideos = [];

  for (const video of videos) {
    try {
      // Get video details to check duration
      const videoId = video.video_id;
      
      // Use the duration from the video object if available
      let durationInSeconds = 0;
      let durationDisplay = 'Unknown';

      if (video.duration) {
        durationInSeconds = parseDuration(video.duration);
        const durationMinutes = Math.floor(durationInSeconds / 60);
        const durationSeconds = durationInSeconds % 60;
        durationDisplay = `${durationMinutes}:${durationSeconds.toString().padStart(2, '0')}`;
      } else {
        // If no duration available, skip the video
        rejectedVideos.push({
          title: video.title,
          duration: 'Unknown',
          reason: 'Could not retrieve video duration'
        });
        console.log(`🚫 REJECTED: "${video.title}" - No duration information available`);
        continue;
      }

      // Apply duration filtering logic
      if (durationSettings.excludeShorts && durationInSeconds < durationSettings.shortsMaxDuration) {
        // Exclude YouTube Shorts entirely if the setting is enabled
        rejectedVideos.push({
          title: video.title,
          duration: durationDisplay,
          reason: `YouTube Shorts are excluded from processing (exclude shorts setting enabled)`
        });
        console.log(`🚫 REJECTED: YouTube Short "${video.title}" (${durationDisplay}) - Shorts excluded from processing`);
        console.log(`🔧 Admin setting 'youtube_exclude_shorts' is ENABLED - excluding all videos under ${durationSettings.shortsMaxDuration} seconds`);
      } else if (durationInSeconds >= durationSettings.minDuration) {
        // Check maximum duration limit (if configured)
        if (durationSettings.maxDuration > 0 && durationInSeconds > durationSettings.maxDuration) {
          rejectedVideos.push({
            title: video.title,
            duration: durationDisplay,
            reason: `Video exceeds maximum duration limit of ${Math.floor(durationSettings.maxDuration / 60)} minutes`
          });
          console.log(`🚫 REJECTED: "${video.title}" (${durationDisplay}) - Exceeds maximum duration limit`);
        } else {
          filteredVideos.push(video);
          console.log(`✅ APPROVED: "${video.title}" (${durationDisplay}) - Meets duration requirements`);
        }
      } else if (!durationSettings.excludeShorts && durationInSeconds < durationSettings.shortsMaxDuration) {
        rejectedVideos.push({
          title: video.title,
          duration: durationDisplay,
          reason: `YouTube Shorts cannot be converted to articles - please select a regular video (under ${durationSettings.shortsMaxDuration}s detected)`
        });
        console.log(`🚫 REJECTED: YouTube Short "${video.title}" (${durationDisplay}) - Shorts cannot be converted to articles`);
      } else {
        rejectedVideos.push({
          title: video.title,
          duration: durationDisplay,
          reason: `Video too short - minimum duration is ${Math.floor(durationSettings.minDuration / 60)} minutes`
        });
        console.log(`🚫 REJECTED: "${video.title}" (${durationDisplay}) - Below minimum duration`);
      }
    } catch (error) {
      console.error(`Error processing video ${video.video_id}:`, error);
      rejectedVideos.push({
        title: video.title,
        duration: 'Unknown',
        reason: 'Error processing video duration'
      });
    }
  }

  console.log(`📊 Duration filtering results: ${filteredVideos.length} approved, ${rejectedVideos.length} rejected`);
  
  if (rejectedVideos.length > 0) {
    console.log(`🚫 Rejected videos:`, rejectedVideos);
  }

  return { filteredVideos, rejectedVideos };
}

// New function to check video qualification for transcript extraction
async function checkVideoQualification(supabase: any, videoId: string, durationSeconds: number, language: string = 'en', publishedAt: string) {
  try {
    const { data: qualification, error } = await supabase.rpc('check_video_qualification', {
      p_video_id: videoId,
      p_duration_seconds: durationSeconds,
      p_language: language,
      p_published_at: publishedAt
    });

    if (error) {
      console.error('Error checking video qualification:', error);
      return { qualifies: false, reason: 'Error checking qualification' };
    }

    return qualification;
  } catch (error) {
    console.error('Error in checkVideoQualification:', error);
    return { qualifies: false, reason: 'Error checking qualification' };
  }
}

// New function to insert transcript
async function insertTranscript(supabase: any, videoId: string, channelId: string, title: string, transcriptText: string, language: string = 'en', publishedAt: string, metadata: any = {}) {
  try {
    const { data: result, error } = await supabase.rpc('insert_transcript', {
      p_video_id: videoId,
      p_channel_id: channelId,
      p_title: title,
      p_transcript_text: transcriptText,
      p_language: language,
      p_published_at: publishedAt,
      p_status: 'complete',
      p_metadata: metadata
    });

    if (error) {
      console.error('Error inserting transcript:', error);
      return { success: false, error: error.message };
    }

    return result;
  } catch (error) {
    console.error('Error in insertTranscript:', error);
    return { success: false, error: 'Error inserting transcript' };
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    })
  }

  // Simple fallback response to test if function is reachable
  if (req.url.includes('test=true')) {
    console.log('🧪 Simple test response')
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Function is reachable',
        test: true
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  try {
    console.log('🚀 YouTube monitor function started')
    
    // Check environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('❌ Missing environment variables:', { supabaseUrl: !!supabaseUrl, supabaseServiceKey: !!supabaseServiceKey })
      throw new Error('Missing required environment variables')
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    console.log('✅ Supabase client created successfully')

    // Parse request body with error handling
    let body
    try {
      body = await req.json()
      console.log('📝 Request body parsed:', body)
    } catch (parseError) {
      console.error('❌ Error parsing request body:', parseError)
      throw new Error('Invalid request body')
    }

    const { 
      channelId, 
      customerId, 
      userId, 
      scheduledRun = false, 
      trigger = 'manual',
      previewMode = false,
      manual = false,
      forceLatest = false,
      action = null,
      time_range = null,
      days = null,
      duration_settings = null,
      transcriptExtraction = false // New parameter for transcript extraction
    } = body

    console.log(`🎥 YouTube Monitor triggered for channel: ${channelId}`)
    console.log(`👤 User: ${userId}, Customer: ${customerId}`)
    console.log(`⚡ Trigger: ${trigger}, Scheduled: ${scheduledRun}`)
    console.log(`📝 Preview Mode: ${previewMode}, Manual: ${manual}, Force Latest: ${forceLatest}`)
    console.log(`🎯 Action: ${action}`)
    console.log(`📄 Transcript Extraction: ${transcriptExtraction}`)

    // Handle transcript extraction mode
    if (transcriptExtraction) {
      console.log('📄 Starting transcript extraction mode')
      
      // Get channels that need monitoring
      const { data: channelsToMonitor, error: channelsError } = await supabase.rpc('get_channels_for_monitoring')
      
      if (channelsError) {
        console.error('❌ Error getting channels for monitoring:', channelsError)
        throw new Error(`Failed to get channels for monitoring: ${channelsError.message}`)
      }

      console.log(`📊 Found ${channelsToMonitor?.length || 0} channels to monitor`)

      const results = [];
      const youtubeManager = new YouTubeApiManager(supabase)

      for (const channel of channelsToMonitor || []) {
        try {
          console.log(`🔍 Processing channel: ${channel.channel_name}`)
          
          // Get videos from YouTube API
          const videos = await youtubeManager.getChannelVideos(channel.channel_id, 30) // Get last 30 days
          
          if (!videos || videos.length === 0) {
            console.log(`📊 No videos found for channel: ${channel.channel_name}`)
            continue
          }

          console.log(`📊 Found ${videos.length} videos for channel ${channel.channel_name}`)

          // Process each video for transcript extraction
          for (const video of videos) {
            try {
              const durationSeconds = parseDuration(video.duration || 'PT0S')
              const qualification = await checkVideoQualification(
                supabase, 
                video.video_id, 
                durationSeconds, 
                'en', // Default to English
                video.published_at
              )

              if (qualification.qualifies) {
                console.log(`✅ Video qualifies for transcript extraction: ${video.title}`)
                
                // Here you would call the transcript extractor
                // For now, we'll just log that it qualifies
                results.push({
                  channel_id: channel.channel_id,
                  video_id: video.video_id,
                  title: video.title,
                  qualifies: true,
                  reason: 'Video meets all criteria'
                })
              } else {
                console.log(`❌ Video does not qualify: ${video.title} - ${qualification.reason}`)
                results.push({
                  channel_id: channel.channel_id,
                  video_id: video.video_id,
                  title: video.title,
                  qualifies: false,
                  reason: qualification.reason
                })
              }
            } catch (videoError) {
              console.error(`❌ Error processing video ${video.video_id}:`, videoError)
            }
          }

          // Update channel monitoring status
          await supabase.rpc('update_channel_monitoring_status', {
            p_channel_id: channel.channel_id,
            p_status: 'checked'
          })

        } catch (channelError) {
          console.error(`❌ Error processing channel ${channel.channel_name}:`, channelError)
          
          // Update channel with error status
          await supabase.rpc('update_channel_monitoring_status', {
            p_channel_id: channel.channel_id,
            p_status: 'error',
            p_error_message: channelError.message
          })
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Transcript extraction monitoring completed',
          channels_processed: channelsToMonitor?.length || 0,
          results: results
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Handle get_channel_videos action (existing functionality)
    if (action === 'get_channel_videos') {
      console.log('🔍 Processing get_channel_videos action')
      
      if (!channelId) {
        throw new Error('Channel ID is required for get_channel_videos action')
      }

      // Get channel details
      const { data: channel, error: channelError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('channel_id', channelId)
        .single()

      if (channelError || !channel) {
        throw new Error(`Channel not found: ${channelError?.message || 'Unknown error'}`)
      }

      // Get duration settings
      const durationSettings = await getDurationSettings(supabase)
      
      // Override with provided settings if available
      if (duration_settings) {
        Object.assign(durationSettings, duration_settings)
      }

      console.log('🔧 Duration settings for video filtering:', durationSettings)

      // Initialize YouTube API manager
      const youtubeManager = new YouTubeApiManager(supabase)
      
      // Get videos from YouTube API
      const videos = await youtubeManager.getChannelVideos(channelId, days || 30)
      
      if (!videos || videos.length === 0) {
        console.log('📊 No videos found for channel:', channelId)
        return new Response(
          JSON.stringify({
            success: true,
            total_videos: 0,
            filtered_videos: 0,
            duration_filtered: 0,
            shorts_filtered: 0,
            videos: []
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      console.log(`📊 Found ${videos.length} videos for channel ${channel.channel_name}`)

      // Filter videos by duration
      const { filteredVideos, rejectedVideos } = await filterVideosByDuration(videos, durationSettings, supabase)
      
      const totalVideos = videos.length
      const filteredCount = filteredVideos.length
      const durationFiltered = totalVideos - filteredCount
      const shortsFiltered = rejectedVideos.filter(v => parseDuration(v.duration) <= durationSettings.shortsMaxDuration).length

      console.log(`📊 Filtering results for ${channel.channel_name}:`)
      console.log(`📊 Total videos: ${totalVideos}`)
      console.log(`📊 After duration filter: ${filteredCount}`)
      console.log(`📊 Duration filtered out: ${durationFiltered}`)
      console.log(`📊 Shorts filtered out: ${shortsFiltered}`)

      return new Response(
        JSON.stringify({
          success: true,
          total_videos: totalVideos,
          filtered_videos: filteredCount,
          duration_filtered: durationFiltered,
          shorts_filtered: shortsFiltered,
          videos: filteredVideos.map(video => ({
            video_id: video.video_id,
            title: video.title,
            duration: video.duration,
            published_at: video.published_at,
            views: video.views,
            thumbnail_url: video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url
          }))
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get user's customer record
    let customer;
    if (customerId) {
      // For scheduled runs, we already have the customer ID
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id, user_id')
        .eq('id', customerId)
        .single();
      
      if (customerError || !customerData) {
        throw new Error(`Customer not found: ${customerError?.message || 'No customer record'}`);
      }
      customer = customerData;
    } else {
      // For manual runs, find customer by user ID
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id, user_id')
        .eq('user_id', userId)
        .single();

      if (customerError || !customerData) {
        // Check if there are any customers at all
        const { data: allCustomers, error: allCustomersError } = await supabase
          .from('customers')
          .select('id, user_id, email')
          .limit(1);
        
        if (allCustomersError) {
          throw new Error(`Database error: ${allCustomersError.message}`);
        }
        
        if (!allCustomers || allCustomers.length === 0) {
          throw new Error('No customers found in database. Please set up a customer account first. You can do this by:\n1. Going to the Admin Dashboard\n2. Adding a customer record\n3. Adding YouTube channels to monitor');
        }
        
        throw new Error(`Customer not found for user ${userId}. Please ensure you have a valid customer account set up.`);
      }
      customer = customerData;
    }

    // Get OpenAI API key - check user keys first, then owner config
    let openaiApiKey = null;
    const actualUserId = userId || customer.user_id;

    // Try to get user's OpenAI API key first
    const { data: userApiKey, error: userKeyError } = await supabase
      .from('user_api_keys')
      .select('api_key, is_valid')
      .eq('user_id', actualUserId)
      .eq('service', 'OpenAI')
      .eq('is_valid', true)
      .order('last_used_at', { ascending: false })
      .limit(1)
      .single();

    if (userApiKey && userApiKey.is_valid) {
      openaiApiKey = userApiKey.api_key;
      console.log('✅ Using user OpenAI API key');
    } else {
      // Fallback to owner's API key
      const { data: ownerApiKey, error: ownerKeyError } = await supabase
        .from('user_api_keys')
        .select('api_key, is_valid')
        .eq('user_id', 'owner') // Assuming owner user ID
        .eq('service', 'OpenAI')
        .eq('is_valid', true)
        .order('last_used_at', { ascending: false })
        .limit(1)
        .single();

      if (ownerApiKey && ownerApiKey.is_valid) {
        openaiApiKey = ownerApiKey.api_key;
        console.log('✅ Using owner OpenAI API key');
      } else {
        // Final fallback to environment variable
        openaiApiKey = Deno.env.get('OPENAI_API_KEY');
        if (openaiApiKey) {
          console.log('✅ Using environment OpenAI API key');
        } else {
          throw new Error('No valid OpenAI API key found');
        }
      }
    }

<<<<<<< HEAD
    // Simple test response
    if (body.test) {
      console.log('🧪 Test mode - returning simple response')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Test response - function is working',
          test: true,
          receivedBody: body
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // If previewMode is true, we need to process all channels for the customer
    if (previewMode) {
      console.log('📝 Preview mode enabled - processing all channels for customer')
      return await processAllChannelsForPreview(supabase, customerId, userId, manual, forceLatest)
    }

    // Single channel monitoring (original functionality)
    if (!channelId) {
      throw new Error('Channel ID is required for single channel monitoring')
    }

    // Get channel details
    const { data: channel, error: channelError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('channel_id', channelId)
      .eq('user_id', customerId)
      .single()

    if (channelError || !channel) {
      throw new Error(`Channel not found: ${channelError?.message || 'Unknown error'}`)
    }

    if (!channel.active_status) {
      console.log('⚠️ Channel is not active, skipping monitoring')
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Channel is not active',
          channelId,
          skipped: true
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Use real YouTube API instead of mock mode
    console.log(`🔍 Performing REAL YouTube monitoring for channel: ${channel.channel_name}`)

    const apiManager = new YouTubeApiManager(supabase)
    await apiManager.initialize()

    // Get recent videos from the channel
    const lastChecked = channel.last_checked_at
    const recentVideos = await apiManager.getRecentVideos(
      channel.channel_id, 
      lastChecked, 
      1000, // min views
      forceLatest
    )

    console.log(`📹 Real monitoring result: ${recentVideos.length} videos found`)

    // Update channel monitoring status
    await supabase
      .from('youtube_channels')
      .update({
        monitoring_status: 'active',
        last_checked_at: new Date().toISOString(),
        last_monitoring_error: null,
        next_retry_at: null,
        retry_attempts: 0,
        updated_at: new Date().toISOString()
      })
      .eq('id', channel.id)

    // Process videos and generate previews if any new videos found
    let previewsCreated = 0
    let articlesCreated = 0

    if (recentVideos.length > 0) {
      console.log(`🆕 Found ${recentVideos.length} new videos for processing`)
      
      // Get duration settings for filtering
      const durationSettings = await getDurationSettings(supabase)
      console.log(`⏱️ Duration settings loaded: min=${durationSettings.minDuration}s, max=${durationSettings.maxDuration}s, excludeShorts=${durationSettings.excludeShorts}`)
      
      // Apply duration filtering
      const { filteredVideos, rejectedVideos } = await filterVideosByDuration(recentVideos, durationSettings, supabase)
      
      if (filteredVideos.length === 0) {
        console.log(`🚫 No videos passed duration filtering criteria`)
        return new Response(
          JSON.stringify({
            success: true,
            message: 'No videos passed duration filtering criteria',
            total_videos_found: recentVideos.length,
            filtered_out: rejectedVideos.length,
            rejected_videos: rejectedVideos
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      
      console.log(`✅ ${filteredVideos.length} videos passed duration filtering, proceeding with processing`)
      
      // Get customer data for preview generation
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('id', customerId)
        .single()

      if (customerError) {
        console.error('Error fetching customer data:', customerError)
        throw new Error('Failed to fetch customer data')
      }

      // Process each filtered video
      for (const video of filteredVideos) {
        try {
          // Generate article preview
          const previewData = await generateArticlePreview(video, customer, supabase)
          
          // Create preview in database
          console.log(`🔍 Creating preview with user_id: ${userId}, user_id: ${customerId}`)
          
          const { data: preview, error: previewError } = await supabase
            .from('article_previews')
            .insert({
              user_id: customerId,
              user_id: userId,
              video_id: video.video_id,
              channel_name: channel.channel_name,
              video_title: video.title,
              video_url: `https://www.youtube.com/watch?v=${video.video_id}`,
              suggested_title: previewData.suggested_title,
              summary: previewData.summary,
              strategic_value: previewData.strategic_value,
              strategic_fit: previewData.strategic_fit,
              status: 'pending',
              created_at: new Date().toISOString(),
              // Add YouTube metadata
              youtube_upload_date: video.published_at,
              youtube_thumbnail_url: video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url,
              youtube_view_count: video.views,
              youtube_data_fetched_at: new Date().toISOString(),
              video_duration: video.duration
            })
            .select()
            .single()

          if (previewError) {
            console.error('Error creating preview:', previewError)
            continue
          }

          previewsCreated++
          console.log(`✅ Created preview for video: ${video.title}`)

        } catch (error) {
          console.error(`Error processing video ${video.video_id}:`, error)
        }
      }

      // Log the event
      await supabase.from('audit_log').insert({
        action: 'youtube_new_videos_detected',
        table_name: 'youtube_channels',
        record_id: channel.id,
        new_values: {
          channel_id: channelId,
          new_videos_count: recentVideos.length,
          filtered_videos_count: filteredVideos.length,
          rejected_videos_count: rejectedVideos.length,
          previews_created: previewsCreated,
          trigger: trigger,
          real_mode: true,
          duration_filtering_applied: true
        }
      })
    }

    // Call monitoring success handler
    await supabase.rpc('handle_monitoring_success', {
      p_channel_id: channelId,
      p_user_id: customerId
    })

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully monitored channel: ${channel.channel_name}`,
        channelId,
        channelName: channel.channel_name,
        trigger,
        scheduledRun,
        realMode: true,
        videosProcessed: recentVideos.length,
        filteredVideosCount: filteredVideos.length,
        rejectedVideosCount: rejectedVideos.length,
        previewsCreated,
        articlesCreated,
        monitoredAt: new Date().toISOString()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ YouTube monitor error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        details: 'Failed to monitor YouTube channel'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})

// Function to process all channels for a customer (for preview mode)
async function processAllChannelsForPreview(supabase: any, customerId: string, userId: string, manual: boolean, forceLatest: boolean) {
  console.log(`📝 Processing all channels for customer ${customerId} in preview mode`)
  console.log(`🔍 Parameters: customerId=${customerId}, userId=${userId}, manual=${manual}, forceLatest=${forceLatest}`)

  try {
    // Get all active channels for the customer (excluding removed channels)
    const { data: channels, error: channelsError } = await supabase
      .rpc('get_active_channels_excluding_removed', {
        p_user_id: userId
      })
=======
    // Get user's customer record first
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, user_id')
      .eq('user_id', userId)
      .single();

    if (customerError || !customer) {
      throw new Error(`Customer not found: ${customerError?.message || 'No customer record'}`);
    }

    // Get user's active YouTube channels using provided userId
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('user_id', userId)
      .eq('active_status', true);
>>>>>>> 0739dbf7 (DEVELOPER TOOLS 08/09/2025 11:47 PM - Channel Manager: Fix 'No new video' detection and YouTube proxy - Cursor)

    if (channelsError) {
      console.error('❌ Error fetching channels:', channelsError)
      throw new Error(`Failed to fetch channels: ${channelsError.message}`)
    }

  if (!channels || channels.length === 0) {
    return new Response(
      JSON.stringify({
        success: true,
<<<<<<< HEAD
        message: 'No active channels found for customer',
        channelsProcessed: 0,
        previewsCreated: 0,
        articlesCreated: 0
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
=======
        message: 'No active channels found',
        previewsCreated: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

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
    for (const channel of channels) {
      try {
        console.log(`📺 Processing channel: ${channel.channel_name} (${channel.channel_id})`);
        
        // Fetch recent videos from this channel
        const videos = await fetchChannelVideos(channel.channel_id, youtubeApiKey);
        
        let processedForChannel = 0;
        let lastProcessedVideoId: string | null = null;

        for (const video of videos) {
          try {
            const videoId = video.id.videoId;
            
            // Check if this video has already been processed
            const alreadyProcessed = await checkIfVideoProcessed(videoId, userId);
            if (alreadyProcessed) {
              console.log(`⏭️ Skipping already processed video: ${video.snippet.title}`);
              continue;
            }

            console.log(`📝 Processing new video: ${video.snippet.title}`);
            
            // Extract transcript
            const transcript = await getVideoTranscript(videoId);
            
    // Generate article preview using AI
    const preview = await generateArticlePreview(video, transcript, userStrategy, openaiApiKey);
    
    // Record AI service usage for article preview generation
    const { error: usageError } = await supabase
      .from('ai_service_usage')
      .insert({
        user_id: userId,
        service_name: 'GPT-4',
        usage_type: 'article_preview_generation',
        content_type: 'article_preview',
        content_id: videoId,
        tokens_consumed: 800, // Estimated tokens for preview generation
        cost_usd: 0.024, // ~800 tokens * $0.03/1K tokens
        metadata: {
          video_id: videoId,
          video_title: video.snippet.title,
          channel_name: channel.channel_name,
          preview_title: preview.title,
          model_used: 'gpt-4.1-2025-04-14'
        }
      });

    if (usageError) {
      console.error(`❌ Error recording AI usage for video ${videoId}:`, usageError);
    } else {
      console.log(`📊 Recorded AI usage for preview generation: ${preview.title}`);
    }
    
    // Store in article_previews table with proper security
            const { error: insertError } = await supabase
              .from('article_previews')
              .insert({
                user_id: userId, // This will be validated by RLS policy
                video_id: videoId,
                video_title: video.snippet.title,
                video_url: `https://www.youtube.com/watch?v=${videoId}`,
                channel_name: channel.channel_name,
                suggested_title: preview.title,
                summary: preview.summary,
                strategic_value: `Strategic content from ${channel.channel_name}`,
                strategic_fit: 'AI Generated',
                status: 'pending'
              });

            if (insertError) {
              console.error(`❌ Error inserting preview for video ${videoId}:`, insertError);
            } else {
              console.log(`✅ Created preview for: ${preview.title}`);
              totalPreviewsCreated++;
              processedForChannel++;
              lastProcessedVideoId = videoId;
            }
            
          } catch (videoError) {
            console.error(`❌ Error processing video ${video.id.videoId}:`, videoError);
            continue; // Continue with next video
          }
        }

        // Update channel last checked time and last processed video
        await supabase
          .from('youtube_channels')
          .update({
            last_checked_at: new Date().toISOString(),
            last_video_processed: lastProcessedVideoId,
          })
          .eq('id', channel.id);
        
      } catch (channelError) {
        console.error(`❌ Error processing channel ${channel.channel_name}:`, channelError);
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
>>>>>>> 0739dbf7 (DEVELOPER TOOLS 08/09/2025 11:47 PM - Channel Manager: Fix 'No new video' detection and YouTube proxy - Cursor)
  }

  console.log(`📺 Found ${channels.length} active channels for processing`)

      // Get customer data using the customer ID directly
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .single()

    if (customerError) {
      throw new Error(`Failed to fetch customer data: ${customerError.message}`)
    }

  const apiManager = new YouTubeApiManager(supabase)
  await apiManager.initialize()

  let totalPreviewsCreated = 0
  let totalArticlesCreated = 0
  let totalVideosProcessed = 0

  // Get duration settings for filtering
  const durationSettings = await getDurationSettings(supabase)
  console.log(`⏱️ Duration settings loaded: min=${durationSettings.minDuration}s, max=${durationSettings.maxDuration}s, excludeShorts=${durationSettings.excludeShorts}`)

  // Process each channel
  for (const channel of channels) {
    try {
      console.log(`🔍 Processing channel: ${channel.channel_name}`)

      // Get recent videos from the channel
      const lastChecked = channel.last_checked_at
      const recentVideos = await apiManager.getRecentVideos(
        channel.channel_id, 
        lastChecked, 
        1000, // min views
        forceLatest
      )

      console.log(`📹 Found ${recentVideos.length} videos for channel ${channel.channel_name}`)

      // Apply duration filtering
      const { filteredVideos, rejectedVideos } = await filterVideosByDuration(recentVideos, durationSettings, supabase)
      
      if (filteredVideos.length === 0) {
        console.log(`🚫 No videos passed duration filtering for channel ${channel.channel_name}`)
        continue
      }
      
      console.log(`✅ ${filteredVideos.length} videos passed duration filtering for channel ${channel.channel_name}`)

      // Process each filtered video
      for (const video of filteredVideos) {
        try {
          // Generate article preview
          const previewData = await generateArticlePreview(video, customer, supabase)
          
          // Create preview in database
          const { data: preview, error: previewError } = await supabase
            .from('article_previews')
            .insert({
              user_id: userId,
              video_id: video.video_id,
              channel_name: channel.channel_name,
              video_title: video.title,
              video_url: `https://www.youtube.com/watch?v=${video.video_id}`,
              suggested_title: previewData.suggested_title,
              summary: previewData.summary,
              strategic_value: previewData.strategic_value,
              strategic_fit: previewData.strategic_fit,
              status: 'pending',
              created_at: new Date().toISOString(),
              // Add YouTube metadata
              youtube_upload_date: video.published_at,
              youtube_thumbnail_url: video.snippet?.thumbnails?.medium?.url || video.snippet?.thumbnails?.default?.url,
              youtube_view_count: video.views,
              youtube_data_fetched_at: new Date().toISOString(),
              video_duration: video.duration
            })
            .select()
            .single()

          if (previewError) {
            console.error('Error creating preview:', previewError)
            continue
          }

          totalPreviewsCreated++
          console.log(`✅ Created preview for video: ${video.title}`)

        } catch (error) {
          console.error(`Error processing video ${video.video_id}:`, error)
        }
      }

      totalVideosProcessed += recentVideos.length

      // Update channel monitoring status
      await supabase
        .from('youtube_channels')
        .update({
          monitoring_status: 'active',
          last_checked_at: new Date().toISOString(),
          last_monitoring_error: null,
          next_retry_at: null,
          retry_attempts: 0,
          updated_at: new Date().toISOString()
        })
        .eq('id', channel.id)

    } catch (error) {
      console.error(`Error processing channel ${channel.channel_name}:`, error)
    }
  }

  console.log(`🎉 Preview mode processing complete: ${totalPreviewsCreated} previews created from ${totalVideosProcessed} videos across ${channels.length} channels`)

  return new Response(
    JSON.stringify({
      success: true,
      message: `Successfully processed ${channels.length} channels in preview mode`,
      channelsProcessed: channels.length,
      videosProcessed: totalVideosProcessed,
      previewsCreated: totalPreviewsCreated,
      articlesCreated: totalArticlesCreated,
      processedAt: new Date().toISOString()
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
  } catch (error) {
    console.error('❌ Error in processAllChannelsForPreview:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        stack: error.stack,
        message: 'Error processing channels for preview'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
}