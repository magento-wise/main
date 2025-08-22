import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ProcessHistoricalVideosRequest {
  channel_id: string;
  user_id: string;
  time_range_days: number;
  channel_name: string;
  batch_mode?: boolean;
  max_videos_per_batch?: number;
  batch_number?: number;
  debugMode?: boolean;
}

interface HistoricalProcessingStatus {
  status: 'pending' | 'processing' | 'completed' | 'failed';
  processed_videos: number;
  total_videos: number;
  error?: string;
}

// Helper function to get YouTube API key
async function getYouTubeApiKey(supabase: any): Promise<string> {
  console.log('🔍 Getting YouTube API key...')
  
  // Use youtube_api_keys table for YouTube API keys
  try {
    console.log('🔍 Trying youtube_api_keys table...')
    const { data: youtubeKeys, error: youtubeError } = await supabase
      .from('youtube_api_keys')
      .select('api_key')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (!youtubeError && youtubeKeys && youtubeKeys.api_key) {
      console.log('✅ YouTube API key found in youtube_api_keys table')
      return youtubeKeys.api_key
    }
  } catch (error) {
    console.log('⚠️ youtube_api_keys table query failed:', error)
  }

  console.error('❌ No YouTube API keys found in youtube_api_keys table')
  throw new Error('No active YouTube API keys found. Please add a YouTube API key in the admin settings.')
}

// Helper function to get duration settings
async function getDurationSettings(supabase: any, userId: string) {
  try {
    // Try to get user-specific settings first
    const { data: userSettings } = await supabase
      .from('youtube_duration_settings')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (userSettings) {
      return {
        minDuration: userSettings.min_duration_seconds || 300, // 5 minutes
        maxDuration: userSettings.max_duration_seconds || 3600, // 1 hour
        excludeShorts: userSettings.exclude_shorts || true
      }
    }

    // Try to get global settings
    const { data: globalSettings } = await supabase
      .from('youtube_duration_settings')
      .select('*')
      .is('user_id', null)
      .single()

    if (globalSettings) {
      return {
        minDuration: globalSettings.min_duration_seconds || 300,
        maxDuration: globalSettings.max_duration_seconds || 3600,
        excludeShorts: globalSettings.exclude_shorts || true
      }
    }
  } catch (error) {
    console.log('⚠️ Could not fetch duration settings, using defaults')
  }

  // Fallback to system-wide settings or defaults
  try {
    const { data: systemSettings } = await supabase
      .from('system_controls')
      .select('youtube_min_duration, youtube_max_duration, youtube_exclude_shorts')
      .eq('key', 'youtube_duration_settings')
      .single()

    if (systemSettings) {
      return {
        minDuration: systemSettings?.youtube_min_duration || 300,
        maxDuration: systemSettings?.youtube_max_duration || 3600,
        excludeShorts: systemSettings?.youtube_exclude_shorts !== false
      }
    }
  } catch (error) {
    console.log('⚠️ Could not fetch system controls, using defaults')
  }

  // Default settings
  return {
    minDuration: 300, // 5 minutes
    maxDuration: 3600, // 1 hour
    excludeShorts: true
  }
}

// Helper function to parse YouTube duration
function parseDuration(duration: string): number {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  if (!match) return 0
  
  const hours = parseInt(match[1] || '0')
  const minutes = parseInt(match[2] || '0')
  const seconds = parseInt(match[3] || '0')
  
  return hours * 3600 + minutes * 60 + seconds
}

// Helper function to filter videos by duration
function filterVideosByDuration(videos: any[], settings: any) {
  const filtered = []
  const rejected = []

  for (const video of videos) {
    const duration = parseDuration(video.contentDetails?.duration || 'PT0S')
    const isShort = duration < 60 // Less than 1 minute is considered a short
    
    // Check duration limits
    if (duration < settings.minDuration || duration > settings.maxDuration) {
      rejected.push({ ...video, reason: 'duration' })
      continue
    }
    
    // Check shorts exclusion
    if (settings.excludeShorts && isShort) {
      rejected.push({ ...video, reason: 'shorts' })
      continue
    }
    
    filtered.push(video)
  }

  return { filtered, rejected }
}

// Helper function to create fallback transcript from metadata
function createFallbackTranscript(title: string, description: string): string {
  if (description && description.length > 50) {
    // Create a more comprehensive transcript from title and description
    let enhancedTranscript = `Video Title: ${title}\n\nVideo Content:\n${description}`
    
    // If description is very long, create structured content
    if (description.length > 1000) {
      const paragraphs = description.split('\n').filter(p => p.trim().length > 0)
      enhancedTranscript = `Title: ${title}\n\n`
      paragraphs.forEach((paragraph, index) => {
        if (paragraph.trim().length > 20) {
          enhancedTranscript += `Section ${index + 1}: ${paragraph.trim()}\n\n`
        }
      })
    }
    
    return enhancedTranscript;
  } else {
    // Fallback for videos without description
    return `Title: ${title}\n\nThis video covers topics related to the title. The content provides valuable insights and information for viewers interested in this subject matter.`;
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Parse request body
    const { 
      channel_id, 
      user_id, 
      time_range_days, 
      channel_name, 
      batch_mode = false,
      max_videos_per_batch = 10,
      batch_number = 1,
      debugMode = false 
    }: ProcessHistoricalVideosRequest = await req.json()

    if (debugMode) {
      console.log('🔍 DEBUG - Process Historical Videos Request:', {
        channel_id,
        user_id,
        time_range_days,
        channel_name,
        batch_mode,
        max_videos_per_batch,
        batch_number,
        debugMode
      })
    }

    // Validate required parameters
    if (!channel_id || !user_id) {
      throw new Error('Missing required parameters: channel_id, user_id')
    }

    // Get channel information
    console.log('🔍 Getting channel information:', { channel_id, user_id })
    
    const { data: channel, error: channelError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('channel_id', channel_id)
      .eq('user_id', user_id)
      .single()

    if (channelError) {
      console.error('❌ Channel lookup error:', channelError)
      throw new Error(`Channel lookup failed: ${channelError.message}`)
    }

    if (!channel) {
      console.error('❌ Channel not found:', { channel_id, user_id })
      throw new Error(`Channel not found for channel_id: ${channel_id}, user_id: ${user_id}`)
    }

    console.log('✅ Channel found:', { channel_name: channel.channel_name, channel_id: channel.channel_id })

    // Log the start of historical processing
    const processingStartTime = new Date().toISOString()
    const { data: logEntry, error: logError } = await supabase
      .from('historical_processing_log')
      .insert({
        user_id: user_id,
        channel_id: channel_id,
        channel_name: channel.channel_name,
        time_range_days: time_range_days,
        status: 'started',
        started_at: processingStartTime,
        batch_mode: batch_mode,
        max_videos_per_batch: max_videos_per_batch,
        batch_number: batch_number
      })
      .select()
      .single()

    if (logError) {
      console.warn('⚠️ Could not log to historical_processing_log:', logError)
    } else {
      console.log('📝 Logged processing start:', logEntry)
    }

    // Check if historical processing is already in progress
    const metadata = channel.metadata as any
    const historicalProcessing = metadata?.historical_processing

    if (historicalProcessing?.status === 'processing') {
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Historical processing already in progress for this channel' 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 409
        }
      )
    }

    // Update channel metadata to mark processing as started
    const updatedMetadata = {
      ...metadata,
      historical_processing: {
        ...historicalProcessing,
        status: 'processing' as const,
        started_at: new Date().toISOString(),
        target_months: time_range_days > 0 ? Math.ceil(time_range_days / 30) : 0, // 0 for "All Time"
        processed_videos: 0,
        total_videos: 0
      }
    }

    const { error: updateError } = await supabase
      .from('youtube_channels')
      .update({ metadata: updatedMetadata })
      .eq('channel_id', channel_id)
      .eq('user_id', user_id)

    if (updateError) {
      throw new Error('Failed to update channel processing status')
    }

    try {
      // Get YouTube API key
      console.log('🔑 Getting YouTube API key...')
      const apiKey = await getYouTubeApiKey(supabase)
      console.log('✅ YouTube API key obtained successfully')
      
      // Get duration settings
      console.log('⚙️ Getting duration settings...')
      const durationSettings = await getDurationSettings(supabase, user_id)
      console.log('✅ Duration settings loaded:', durationSettings)
      
      // Validate API key by making a test call
      console.log('🧪 Testing YouTube API key...')
      const testResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${channel_id}&key=${apiKey}`
      )
      
      if (!testResponse.ok) {
        const errorText = await testResponse.text()
        console.error('❌ YouTube API key test failed:', {
          status: testResponse.status,
          statusText: testResponse.statusText,
          error: errorText
        })
        throw new Error(`YouTube API key validation failed: ${testResponse.status} - ${errorText}`)
      }
      
      const testData = await testResponse.json()
      if (testData.error) {
        console.error('❌ YouTube API returned error during test:', testData.error)
        throw new Error(`YouTube API error: ${testData.error.message || 'Unknown error'}`)
      }
      
      console.log('✅ YouTube API key validation successful')
      
      if (debugMode) {
        console.log('🔍 DEBUG - Starting historical processing for channel:', channel_name)
        console.log('🔍 DEBUG - Time range days:', time_range_days)
        console.log('🔍 DEBUG - Duration settings:', durationSettings)
      }

      // Get channel's upload playlist ID
      console.log('📺 Getting channel details from YouTube API...')
      const channelResponse = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=snippet,contentDetails&id=${channel_id}&key=${apiKey}`
      )

      if (!channelResponse.ok) {
        const errorText = await channelResponse.text()
        console.error('❌ YouTube API channel request failed:', {
          status: channelResponse.status,
          statusText: channelResponse.statusText,
          error: errorText
        })
        throw new Error(`Failed to get channel details: ${channelResponse.status} - ${errorText}`)
      }

      const channelData = await channelResponse.json()
      console.log('✅ Channel data received:', {
        channelId: channel_id,
        itemsCount: channelData.items?.length || 0,
        hasError: !!channelData.error
      })
      
      if (channelData.error) {
        console.error('❌ YouTube API returned error:', channelData.error)
        throw new Error(`YouTube API error: ${channelData.error.message || 'Unknown error'}`)
      }
      
      if (!channelData.items || channelData.items.length === 0) {
        throw new Error('Channel not found in YouTube API')
      }

      // Check if channel has uploads playlist
      const uploadsPlaylistId = channelData.items[0].contentDetails?.relatedPlaylists?.uploads
      if (!uploadsPlaylistId) {
        throw new Error('Channel does not have an uploads playlist')
      }
      
      console.log('✅ Uploads playlist ID found:', uploadsPlaylistId)
      
      // Calculate date threshold for filtering
      let publishedAfter = ''
      if (time_range_days > 0) {
        const thresholdDate = new Date()
        thresholdDate.setDate(thresholdDate.getDate() - time_range_days)
        publishedAfter = thresholdDate.toISOString()
      }

      // Get videos from uploads playlist
      let allVideos: any[] = []
      let nextPageToken = ''
      const maxResults = 50

      do {
        const playlistUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadsPlaylistId}&maxResults=${maxResults}&key=${apiKey}${nextPageToken ? `&pageToken=${nextPageToken}` : ''}`
        
        console.log(`📋 Fetching playlist page ${nextPageToken ? 'with token' : 'first page'}...`)
        const playlistResponse = await fetch(playlistUrl)
        
        if (!playlistResponse.ok) {
          const errorText = await playlistResponse.text()
          console.error('❌ Playlist request failed:', {
            status: playlistResponse.status,
            statusText: playlistResponse.statusText,
            error: errorText
          })
          throw new Error(`Failed to get playlist videos: ${playlistResponse.status} - ${errorText}`)
        }

        const playlistData = await playlistResponse.json()
        
        if (playlistData.error) {
          console.error('❌ YouTube API returned playlist error:', playlistData.error)
          throw new Error(`YouTube API playlist error: ${playlistData.error.message || 'Unknown error'}`)
        }
        
        const videos = playlistData.items || []
        console.log(`✅ Retrieved ${videos.length} videos from playlist`)
        
        // Filter by date if specified
        const filteredVideos = time_range_days > 0 
          ? videos.filter((video: any) => new Date(video.snippet.publishedAt) >= new Date(publishedAfter))
          : videos

        allVideos.push(...filteredVideos)
        nextPageToken = playlistData.nextPageToken || ''
        
        // Limit total videos to process
        if (allVideos.length >= max_videos_per_batch * 2) {
          break
        }
      } while (nextPageToken)

      // Get detailed video information
      const videoIds = allVideos.map(video => video.snippet.resourceId.videoId)
      const detailedVideos: any[] = []

      // Process videos in batches of 50 (YouTube API limit)
      for (let i = 0; i < videoIds.length; i += 50) {
        const batch = videoIds.slice(i, i + 50)
        const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${batch.join(',')}&key=${apiKey}`
        
        const videosResponse = await fetch(videosUrl)
        
        if (!videosResponse.ok) {
          throw new Error(`Failed to get video details: ${videosResponse.status}`)
        }

        const videosData = await videosResponse.json()
        detailedVideos.push(...(videosData.items || []))
      }

      // Filter videos by duration settings
      const { filtered: processedVideos, rejected: rejectedVideos } = filterVideosByDuration(detailedVideos, durationSettings)

      if (debugMode) {
        console.log('🔍 DEBUG - Video processing results:', {
          totalVideos: detailedVideos.length,
          processedVideos: processedVideos.length,
          rejectedVideos: rejectedVideos.length,
          durationSettings
        })
      }

      // Create article previews for processed videos with enhanced transcript extraction
      console.log(`📝 Creating article previews for ${processedVideos.length} videos...`)
      let articlePreviewsCreated = 0
      
      // Initialize Enhanced Transcript Service with error handling
      let transcriptService: any = null;
      let apiManager: any = null;
      
      try {
        console.log('🔧 Initializing Enhanced Transcript Service...');
        
        // Import the Enhanced Transcript Service
        const { EnhancedTranscriptService } = await import('../youtube-monitor/enhanced-transcript-service.ts');
        const { YouTubeApiManager } = await import('../youtube-monitor/youtube-api-manager.ts');
        
        // Initialize YouTube API Manager and Enhanced Transcript Service
        apiManager = new YouTubeApiManager(supabase);
        await apiManager.initialize();
        transcriptService = new EnhancedTranscriptService(apiManager, supabase);
        
        console.log('✅ Enhanced Transcript Service initialized successfully');
      } catch (importError) {
        console.error('❌ Failed to initialize Enhanced Transcript Service:', importError);
        console.log('⚠️ Will use fallback transcript extraction method');
      }
      
      for (const video of processedVideos) {
        try {
          // Extract video metadata
          const title = video.snippet?.title || 'Untitled Video'
          const description = video.snippet?.description || ''
          const channelTitle = video.snippet?.channelTitle || channel_name
          const videoId = video.id
          const publishedAt = video.snippet?.publishedAt || new Date().toISOString()
          const viewCount = parseInt(video.statistics?.viewCount || '0', 10)
          const duration = video.contentDetails?.duration || 'PT0S'
          
          console.log(`🎯 Processing video: ${title} (${videoId})`)
          
          // Use EnhancedTranscriptService for real transcript extraction
          let transcript = ''
          let transcriptSource = 'metadata_extraction';
          let transcriptConfidence = 0.7;
          
          if (transcriptService) {
            try {
              console.log(`🔍 Starting enhanced transcript extraction for video: ${videoId}`);
              transcript = await transcriptService.extractTranscript(videoId, user_id);
              console.log(`✅ Enhanced transcript extracted: ${transcript.length} characters`);
              
              // The EnhancedTranscriptService already stores the transcript, so we don't need to store it again
              // Just log that it was stored
              console.log(`💾 Transcript automatically stored in youtube_transcript_master by EnhancedTranscriptService`);
              
            } catch (transcriptError) {
              console.log(`⚠️ Enhanced transcript extraction failed for ${videoId}:`, transcriptError);
              // Fallback to simple metadata extraction
              transcript = createFallbackTranscript(title, description);
            }
          } else {
            console.log(`🔄 Using fallback transcript extraction for ${videoId}`);
            transcript = createFallbackTranscript(title, description);
            
            // Store fallback transcript manually in youtube_transcript_master
            try {
              await supabase
                .from('youtube_transcript_master')
                .upsert({
                  video_id: videoId,
                  language: 'en',
                  transcript: transcript,
                  source: transcriptSource,
                  confidence: transcriptConfidence,
                  user_id: user_id,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString()
                }, {
                  onConflict: 'video_id,language'
                });
              
              console.log(`💾 Stored fallback transcript for video: ${videoId}`);
            } catch (storeError) {
              console.error(`❌ Failed to store fallback transcript for ${videoId}:`, storeError);
            }
          }
          
          // Create enhanced summary from transcript or description
          let summary = ''
          if (transcript && transcript.length > 100) {
            // Use first part of transcript as summary
            summary = transcript.substring(0, 500).trim()
            if (summary.length < transcript.length) {
              summary += '...'
            }
          } else if (description && description.length > 50) {
            // Fallback to description
            summary = description.substring(0, 500).trim()
            if (summary.length < description.length) {
              summary += '...'
            }
          } else {
            // Final fallback
            summary = `Video analysis: ${title}. This video content provides insights and information relevant to the topic.`
          }
          
          // Extract keywords from title and transcript for SEO
          const titleWords = title.toLowerCase().split(/\s+/).filter(word => word.length > 3)
          const transcriptWords = transcript.toLowerCase().split(/\s+/).filter(word => word.length > 4)
          const keywords = [...new Set([...titleWords.slice(0, 3), ...transcriptWords.slice(0, 5)])]
          
          // Generate article preview data with enhanced metadata
          const preview = {
            video_id: videoId,
            channel_name: channelTitle,
            video_title: title,
            video_url: `https://youtube.com/watch?v=${videoId}`,
            suggested_title: `${title} - Complete Analysis and Insights`,
            summary: summary,
            strategic_fit: 'Historical Content Analysis',
            strategic_value: JSON.stringify({
              geoAlignment: 'Content aligns with your target geography and audience',
              seoOpportunities: keywords.slice(0, 5),
              audienceMatch: 'Matches your target audience demographics and interests',
              geographicRelevance: 85,
              keywordOpportunities: keywords,
              contentMetrics: {
                viewCount: viewCount,
                publishedDate: publishedAt,
                duration: duration,
                transcriptLength: transcript.length,
                hasRichContent: transcript.length > 500
              }
            }),
            status: null, // null for pending in New Suggestions
            user_id: user_id
          }
          
          // Insert into article_previews
          const { error: insertError } = await supabase
            .from('article_previews')
            .insert(preview)
          
          if (insertError) {
            console.error(`❌ Failed to create article preview for video ${videoId}:`, insertError)
          } else {
            articlePreviewsCreated++
            console.log(`✅ Created enhanced article preview for: ${title}`)
          }
        } catch (error) {
          console.error(`❌ Error creating article preview for video ${video.id}:`, error)
        }
      }
      
      console.log(`📊 Created ${articlePreviewsCreated} article previews out of ${processedVideos.length} processed videos`)

      // Create time range label for logging
      const timeRangeLabel = time_range_days === 0 ? 'All Time' : `${time_range_days} Days`
      
      // Log processing to historical_processing_log table (if it exists)
      try {
        const { error: logError } = await supabase
          .from('historical_processing_log')
          .insert({
            user_id: user_id,
            channel_id: channel_id,
            channel_name: channel_name,
            time_range: time_range_days === 0 ? 'all' : `${time_range_days}days`,
            time_range_label: timeRangeLabel,
            videos_processed: processedVideos.length,
            status: 'completed',
            processing_completed_at: new Date().toISOString()
          })

        if (logError) {
          console.error('Error logging processing history:', logError)
        } else {
          console.log('✅ Processing logged to historical_processing_log')
        }
      } catch (logError) {
        console.warn('⚠️ Could not log to historical_processing_log table (table may not exist):', logError)
      }

      // Update channel metadata to mark processing as completed
      const completedMetadata = {
        ...updatedMetadata,
        historical_processing: {
          ...updatedMetadata.historical_processing,
          status: 'completed' as const,
          processed_videos: processedVideos.length,
          total_videos: detailedVideos.length,
          completed_at: new Date().toISOString()
        }
      }

      await supabase
        .from('youtube_channels')
        .update({ metadata: completedMetadata })
        .eq('channel_id', channel_id)
        .eq('user_id', user_id)

      // Log successful completion
      const processingEndTime = new Date().toISOString()
      const { error: completionLogError } = await supabase
        .from('historical_processing_log')
        .update({
          status: 'completed',
          completed_at: processingEndTime,
          processed_videos: processedVideos.length,
          total_videos: detailedVideos.length,
          rejected_videos: rejectedVideos.length,
          duration_seconds: Math.floor((new Date(processingEndTime).getTime() - new Date(processingStartTime).getTime()) / 1000)
        })
        .eq('user_id', user_id)
        .eq('channel_id', channel_id)
        .eq('started_at', processingStartTime)

      if (completionLogError) {
        console.warn('⚠️ Could not log completion to historical_processing_log:', completionLogError)
      } else {
        console.log('📝 Logged processing completion')
      }

      const response = {
        success: true,
        message: `Successfully processed ${processedVideos.length} videos from ${channel_name} (${timeRangeLabel}). ${articlePreviewsCreated} article previews created and queued for review.`,
        channel_id,
        processed_count: processedVideos.length,
        total_videos: detailedVideos.length,
        rejected_count: rejectedVideos.length,
        article_previews_created: articlePreviewsCreated,
        status: 'completed' as const
      }

      if (debugMode) {
        console.log('🔍 DEBUG - Historical processing response:', response)
      }

      return new Response(
        JSON.stringify(response),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )

    } catch (processingError) {
      console.error('Video processing error:', processingError)
      
      // Log processing failure
      const processingEndTime = new Date().toISOString()
      const { error: failureLogError } = await supabase
        .from('historical_processing_log')
        .update({
          status: 'failed',
          completed_at: processingEndTime,
          error_message: processingError.message,
          duration_seconds: Math.floor((new Date(processingEndTime).getTime() - new Date(processingStartTime).getTime()) / 1000)
        })
        .eq('user_id', user_id)
        .eq('channel_id', channel_id)
        .eq('started_at', processingStartTime)

      if (failureLogError) {
        console.warn('⚠️ Could not log failure to historical_processing_log:', failureLogError)
      } else {
        console.log('📝 Logged processing failure')
      }
      
      // Update channel metadata to mark processing as failed
      const failedMetadata = {
        ...updatedMetadata,
        historical_processing: {
          ...updatedMetadata.historical_processing,
          status: 'failed' as const,
          error: processingError.message,
          completed_at: new Date().toISOString()
        }
      }

      await supabase
        .from('youtube_channels')
        .update({ metadata: failedMetadata })
        .eq('channel_id', channel_id)
        .eq('user_id', user_id)

      throw processingError
    }

  } catch (error) {
    console.error('Process Historical Videos Error:', error)
    
    // Log detailed error information
    console.error('❌ Detailed error information:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      cause: error.cause
    })

    // Check if it's a YouTube API error
    if (error.message?.includes('YouTube API') || error.message?.includes('API key')) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `YouTube API Error: ${error.message}`,
          suggestion: 'Check YouTube API keys in youtube_api_keys table'
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500
        }
      )
    }

    // Check if it's a channel not found error
    if (error.message?.includes('Channel not found')) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: `Channel Error: ${error.message}`,
          suggestion: 'Verify channel_id exists and is accessible'
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 404
        }
      )
    }

    // Generic error response
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Internal server error',
        errorType: error.name || 'UnknownError'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})