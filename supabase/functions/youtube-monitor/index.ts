
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { YouTubeApiManager } from './youtube-api-manager.ts'
import { TranscriptExtractor } from './transcript-extractor.ts'
import { ContentProcessor } from './content-processor.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🎬 Starting YouTube monitoring cycle...')

    // Parse request body to check if this is a manual run or scheduled
    const body = await req.text()
    let requestData: any = {}
    try {
      requestData = JSON.parse(body)
    } catch (e) {
      // If parsing fails, treat as automated run
    }

    const isManualRun = requestData.manual === true
    const isScheduledRun = requestData.scheduled === true
    const targetCustomerId = requestData.customerId
    const customerEmail = requestData.customerEmail

    console.log(`📋 Running in ${isManualRun ? 'MANUAL' : isScheduledRun ? 'SCHEDULED' : 'AUTOMATIC'} mode`)
    if (targetCustomerId) {
      console.log(`🎯 Targeting specific customer: ${customerEmail || targetCustomerId}`)
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Check if OpenAI API key is available
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY')
    if (!openaiApiKey) {
      console.error('❌ OpenAI API key not found in environment variables')
      return new Response(JSON.stringify({ 
        success: false,
        error: 'OpenAI API key not configured. Please add your OpenAI API key in the Supabase secrets.',
        message: 'OpenAI API key required for article generation.',
        processed: 0,
        articlesCreated: 0
      }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Initialize managers
    const apiManager = new YouTubeApiManager(supabase)
    
    // Initialize API manager and check for available keys
    try {
      const keyCount = await apiManager.initialize()
      console.log(`🔑 Successfully initialized with ${keyCount} usable API keys`)
    } catch (initError) {
      console.error('❌ Failed to initialize API manager:', initError)
      return new Response(JSON.stringify({ 
        success: false,
        error: initError.message,
        message: 'YouTube API initialization failed. Please check your API keys.',
        processed: 0,
        articlesCreated: 0
      }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    const transcriptExtractor = new TranscriptExtractor(apiManager)
    const contentProcessor = new ContentProcessor(supabase)

    // Get system configuration
    const { data: config } = await supabase
      .from('system_config')
      .select('*')
      .single()

    if (!config?.enable_auto_monitoring && !isManualRun) {
      console.log('⏸️ Auto monitoring is disabled')
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'Monitoring disabled',
        processed: 0 
      }), { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Build query for active channels
    let channelsQuery = supabase
      .from('youtube_channels')
      .select(`
        *,
        customers!inner(
          id, email, full_name, strategy_settings,
          audience_challenges, audience_aspirations, user_id,
          brand_settings
        )
      `)
      .eq('active_status', true)
      .eq('monitoring_enabled', true)

    // If targeting a specific customer, filter by customer ID
    if (targetCustomerId) {
      channelsQuery = channelsQuery.eq('customer_id', targetCustomerId)
    }

    const { data: channels, error: channelsError } = await channelsQuery

    if (channelsError) {
      throw new Error(`Failed to fetch channels: ${channelsError.message}`)
    }

    if (!channels || channels.length === 0) {
      const message = targetCustomerId 
        ? `No active channels found for customer ${customerEmail || targetCustomerId}`
        : 'No active channels found for monitoring'
      console.log(`📺 ${message}`)
      return new Response(JSON.stringify({ 
        success: true, 
        message: message,
        processed: 0,
        articlesCreated: 0
      }), { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    console.log(`📺 Found ${channels.length} channels to monitor${targetCustomerId ? ` for customer ${customerEmail}` : ''}`)

    let totalProcessed = 0
    let articlesCreated = 0
    const results = []

    // Process each channel
    for (const channel of channels) {
      try {
        console.log(`🔍 Monitoring channel: ${channel.channel_name} (ID: ${channel.channel_id}) for customer ${channel.customers?.email}`)
        
        // Validate channel ID before making API calls
        if (!channel.channel_id || typeof channel.channel_id !== 'string') {
          console.log(`⚠️ Invalid channel ID for ${channel.channel_name}: ${channel.channel_id}`)
          results.push({
            channel: channel.channel_name,
            customer: channel.customers?.email,
            error: 'Invalid channel ID format'
          })
          continue
        }

        const cleanChannelId = channel.channel_id.trim()
        if (cleanChannelId.length !== 24 || !cleanChannelId.startsWith('UC')) {
          console.log(`⚠️ Invalid channel ID format for ${channel.channel_name}: ${cleanChannelId}`)
          
          // Update channel status to indicate invalid ID
          await supabase
            .from('youtube_channels')
            .update({ 
              active_status: false,
              last_error: 'Invalid channel ID format'
            })
            .eq('id', channel.id)
          
          results.push({
            channel: channel.channel_name,
            customer: channel.customers?.email,
            error: 'Invalid channel ID format - channel deactivated'
          })
          continue
        }
        
        // Get videos from channel
        let videos = []
        try {
          videos = await apiManager.getRecentVideos(
            cleanChannelId,
            channel.last_checked_at,
            channel.min_views_threshold || 1000,
            isManualRun
          )
          console.log(`📹 Successfully retrieved ${videos.length} videos for ${channel.channel_name}`)
        } catch (apiError) {
          console.error(`❌ API error for channel ${channel.channel_name}:`, apiError)
          
          // Update channel with error information
          await supabase
            .from('youtube_channels')
            .update({
              last_error: apiError.message,
              last_checked_at: new Date().toISOString()
            })
            .eq('id', channel.id)
          
          results.push({
            channel: channel.channel_name,
            customer: channel.customers?.email,
            error: `API Error: ${apiError.message}`
          })
          continue
        }

        console.log(`📹 Found ${videos.length} ${isManualRun ? 'latest' : 'new'} videos for ${channel.channel_name}`)
        let channelArticlesCreated = 0
        const skippedReasons: string[] = []

        // Process each video (limit to prevent overwhelming in manual mode)
        const videosToProcess = isManualRun ? videos.slice(0, 3) : videos
        
        for (const video of videosToProcess) {
          try {
            console.log(`🎬 Processing video: ${video.snippet?.title || 'Unknown'} (${video.id}) for customer ${channel.customers?.email}`)
            
            // Check for duplicate articles by video ID
            console.log(`🔍 Checking for existing articles with video ID: ${video.id}`)
            const { data: existingByVideoId } = await supabase
              .from('articles')
              .select('id, created_at, title')
              .eq('video_id', video.id)
              .eq('customer_id', channel.customer_id)
              .single()

            if (existingByVideoId) {
              const existingDate = new Date(existingByVideoId.created_at).toLocaleDateString()
              console.log(`⏭️ Video ${video.id} already processed on ${existingDate}`)
              skippedReasons.push(`Video "${video.snippet?.title}" already used to generate article "${existingByVideoId.title}" on ${existingDate}`)
              continue
            }

            // Extract content from video metadata first to check for transcript duplicates
            console.log(`📝 Extracting content for video: ${video.snippet?.title || 'Unknown'}`)
            const content = await transcriptExtractor.extractTranscript(video.id)

            const minContentLength = isManualRun ? 100 : 500
            
            if (!content || content.length < minContentLength) {
              console.log(`⚠️ Content too short or unavailable for ${video.id} (${content?.length || 0} chars, need ${minContentLength})`)
              skippedReasons.push(`Video "${video.snippet?.title}" has insufficient content (${content?.length || 0} chars, need ${minContentLength})`)
              continue
            }

            // Check for duplicate articles by exact transcript match
            if (content && content.length > 100) {
              console.log(`🔍 Checking for existing articles with same transcript content`)
              const { data: existingByTranscript } = await supabase
                .from('articles')
                .select('id, created_at, title, analytics_data')
                .eq('customer_id', channel.customer_id)

              if (existingByTranscript && existingByTranscript.length > 0) {
                // Check if any existing article has the same transcript in analytics_data
                for (const existingArticle of existingByTranscript) {
                  const existingTranscript = existingArticle.analytics_data?.generation_metadata?.original_transcript
                  if (existingTranscript && existingTranscript === content) {
                    const existingDate = new Date(existingArticle.created_at).toLocaleDateString()
                    console.log(`⏭️ Duplicate transcript found for article "${existingArticle.title}" created on ${existingDate}`)
                    skippedReasons.push(`Video "${video.snippet?.title}" has identical transcript to existing article "${existingArticle.title}" created on ${existingDate}`)
                    continue
                  }
                }
              }
            }

            // Generate article content using OpenAI
            console.log(`🤖 Generating article for: ${video.snippet?.title || 'Unknown'}`)
            const article = await contentProcessor.generateArticle(
              video.snippet?.title || 'Untitled',
              content,
              channel.customers?.strategy_settings || {},
              {
                channelName: channel.channel_name,
                videoUrl: `https://www.youtube.com/watch?v=${video.id}`,
                videoViews: parseInt(video.statistics?.viewCount) || 0
              }
            )

            if (!article) {
              console.log(`❌ Failed to generate article for ${video.id}`)
              skippedReasons.push(`Video "${video.snippet?.title}" failed article generation`)
              continue
            }

            // Create article in database with original transcript stored for duplicate detection
            const { data: newArticle, error: articleError } = await supabase
              .from('articles')
              .insert({
                customer_id: channel.customer_id,
                video_id: video.id,
                channel_name: channel.channel_name,
                title: article.title,
                content: article.content,
                excerpt: article.excerpt,
                status: 'pending',
                analytics_data: {
                  strategy_settings_used: channel.customers?.strategy_settings,
                  generation_metadata: {
                    video_views: parseInt(video.statistics?.viewCount) || 0,
                    video_duration: video.contentDetails?.duration || 0,
                    content_length: content.length,
                    content_source: 'video_metadata',
                    generated_via: isManualRun ? 'manual' : isScheduledRun ? 'scheduled' : 'automatic',
                    customer_email: channel.customers?.email,
                    original_transcript: content // Store for duplicate detection
                  }
                }
              })
              .select()
              .single()

            if (articleError) {
              console.error(`❌ Failed to create article for ${video.id}:`, articleError)
              skippedReasons.push(`Video "${video.snippet?.title}" failed database insertion`)
              continue
            }

            console.log(`✅ Created article: ${article.title} for customer ${channel.customers?.email}`)
            articlesCreated++
            channelArticlesCreated++

            // Generate banner for the new article
            try {
              await generateBannerForArticle(supabase, newArticle, channel.customers)
            } catch (bannerError) {
              console.error(`⚠️ Banner generation failed for article ${newArticle.id}:`, bannerError)
              // Don't fail the entire process if banner generation fails
            }

            totalProcessed++

          } catch (videoError) {
            console.error(`❌ Error processing video ${video.id}:`, videoError)
            skippedReasons.push(`Video "${video.snippet?.title}" processing error: ${videoError.message}`)
            continue
          }
        }

        // Update channel last checked time and stats
        const updateData: any = {
          last_checked_at: new Date().toISOString(),
          articles_generated: (channel.articles_generated || 0) + channelArticlesCreated,
          last_error: null // Clear any previous errors
        }

        if (videos.length > 0) {
          updateData.last_video_processed = videos[0].id
        }

        await supabase
          .from('youtube_channels')
          .update(updateData)
          .eq('id', channel.id)

        results.push({
          channel: channel.channel_name,
          customer: channel.customers?.email,
          videosFound: videos.length,
          articlesCreated: channelArticlesCreated,
          skippedReasons: skippedReasons.length > 0 ? skippedReasons : undefined
        })

      } catch (channelError) {
        console.error(`❌ Error processing channel ${channel.channel_name}:`, channelError)
        
        // Update channel with error information
        await supabase
          .from('youtube_channels')
          .update({
            last_error: channelError.message,
            last_checked_at: new Date().toISOString()
          })
          .eq('id', channel.id)
        
        results.push({
          channel: channel.channel_name,
          customer: channel.customers?.email,
          error: channelError.message
        })
      }
    }

    // Update global check time only if this wasn't a customer-specific run
    if (!targetCustomerId) {
      await supabase
        .from('system_config')
        .update({ last_global_check: new Date().toISOString() })
        .eq('id', config.id)
    }

    // Log API key status
    const keyStatus = apiManager.getKeyStatus()
    console.log(`🔑 API Key Status: ${keyStatus.totalKeys} total, current: ${keyStatus.currentKey}, failed: ${keyStatus.failedKeys.length}`)

    const runType = isManualRun ? 'manual' : isScheduledRun ? 'scheduled' : 'automatic'
    const customerInfo = targetCustomerId ? ` for customer ${customerEmail}` : ''
    console.log(`🎉 ${runType} monitoring cycle complete${customerInfo}. Created ${articlesCreated} articles`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: totalProcessed,
        articlesCreated: articlesCreated,
        results: results,
        apiKeyStatus: keyStatus,
        runType: runType,
        targetCustomer: targetCustomerId ? { id: targetCustomerId, email: customerEmail } : null,
        message: `Successfully created ${articlesCreated} articles from ${channels.length} channels${customerInfo} (${runType} mode)`
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ YouTube monitoring failed:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to monitor YouTube channels',
        success: false,
        processed: 0,
        articlesCreated: 0
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

// Helper function to generate banner for new article
async function generateBannerForArticle(supabase: any, article: any, customer: any) {
  try {
    console.log(`🎨 Generating banner for article: ${article.title}`)

    // Get user's banner settings
    const { data: bannerSettings } = await supabase
      .from('user_banner_settings')
      .select('*')
      .eq('user_id', customer.user_id)
      .maybeSingle()

    if (!bannerSettings) {
      console.log('No banner settings found, skipping banner generation')
      return
    }

    // Get OpenAI API key from environment
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY')

    if (!openaiApiKey) {
      console.log('No OpenAI API key found in environment, skipping banner generation')
      return
    }

    // Generate banner using DALL-E
    const bannerPrompt = `Create a professional blog banner image for an article titled "${article.title}". 
Style: ${bannerSettings.banner_style || 'modern'}
Colors: Use ${bannerSettings.primary_brand_color || '#6366f1'} as primary color
Mood: ${bannerSettings.visual_mood || 'professional'}
Industry: ${bannerSettings.business_industry || 'general'}
Make it visually appealing, relevant to the content, and suitable for a blog header.`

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
      })
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`)
    }

    const imageData = await response.json()
    const imageUrl = imageData.data[0]?.url

    if (imageUrl) {
      // Update article with banner URL
      await supabase
        .from('articles')
        .update({ featured_image_url: imageUrl })
        .eq('id', article.id)

      // Create banner record
      await supabase
        .from('article_banners')
        .insert({
          article_id: article.id,
          user_id: customer.user_id,
          customer_id: customer.id,
          banner_url: imageUrl,
          banner_prompt: bannerPrompt,
          generation_status: 'completed',
          ai_service_used: 'dalle-3',
          generation_settings: bannerSettings
        })

      console.log(`✅ Banner generated and saved for article: ${article.title}`)
    }

  } catch (error) {
    console.error('Banner generation error:', error)
    throw error
  }
}
