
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

    // Parse request body to check if this is a manual run
    const body = await req.text()
    let requestData: any = {}
    try {
      requestData = JSON.parse(body)
    } catch (e) {
      // If parsing fails, treat as automated run
    }

    const isManualRun = requestData.manual === true
    console.log(`📋 Running in ${isManualRun ? 'MANUAL' : 'AUTOMATIC'} mode`)

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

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

    // Get active channels for monitoring
    const { data: channels, error: channelsError } = await supabase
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

    if (channelsError) {
      throw new Error(`Failed to fetch channels: ${channelsError.message}`)
    }

    if (!channels || channels.length === 0) {
      console.log('📺 No active channels found for monitoring')
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'No active channels found for monitoring',
        processed: 0,
        articlesCreated: 0
      }), { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    console.log(`📺 Found ${channels.length} channels to monitor`)

    let totalProcessed = 0
    let articlesCreated = 0
    const results = []

    // Process each channel
    for (const channel of channels) {
      try {
        console.log(`🔍 Monitoring channel: ${channel.channel_name} (ID: ${channel.channel_id})`)
        
        // Validate channel ID before making API calls
        if (!channel.channel_id || typeof channel.channel_id !== 'string') {
          console.log(`⚠️ Invalid channel ID for ${channel.channel_name}: ${channel.channel_id}`)
          results.push({
            channel: channel.channel_name,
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
            console.log(`🎬 Processing video: ${video.snippet?.title || 'Unknown'} (${video.id})`)
            
            // Check if already processed
            const { data: existing } = await supabase
              .from('articles')
              .select('id')
              .eq('video_id', video.id)
              .eq('customer_id', channel.customer_id)
              .single()

            if (existing) {
              console.log(`⏭️ Video ${video.id} already processed`)
              skippedReasons.push(`Video "${video.snippet?.title}" already processed`)
              continue
            }

            // Extract transcript
            console.log(`📝 Extracting transcript for video: ${video.snippet?.title || 'Unknown'}`)
            const transcript = await transcriptExtractor.extractTranscript(video.id)

            // More lenient transcript requirement for manual runs
            const minTranscriptLength = isManualRun ? 100 : 500
            
            if (!transcript || transcript.length < minTranscriptLength) {
              console.log(`⚠️ Transcript too short or unavailable for ${video.id} (${transcript?.length || 0} chars, need ${minTranscriptLength})`)
              
              // For manual runs, try to create article with available metadata
              if (isManualRun && video.snippet?.title && video.snippet?.description) {
                const fallbackContent = `Video Title: ${video.snippet.title}\n\nDescription: ${video.snippet.description}`
                if (fallbackContent.length >= minTranscriptLength) {
                  console.log(`📝 Using video metadata as fallback content for manual run`)
                  
                  const article = await contentProcessor.generateArticle(
                    video.snippet.title,
                    fallbackContent,
                    channel.customers?.strategy_settings || {},
                    {
                      channelName: channel.channel_name,
                      videoUrl: `https://www.youtube.com/watch?v=${video.id}`,
                      videoViews: parseInt(video.statistics?.viewCount) || 0
                    }
                  )

                  if (article) {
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
                            transcript_source: 'fallback_metadata'
                          }
                        }
                      })
                      .select()
                      .single()

                    if (!articleError) {
                      console.log(`✅ Created article from metadata: ${article.title}`)
                      articlesCreated++
                      channelArticlesCreated++
                      totalProcessed++

                      // Generate banner for the new article
                      try {
                        await generateBannerForArticle(supabase, newArticle, channel.customers)
                      } catch (bannerError) {
                        console.error(`⚠️ Banner generation failed for article ${newArticle.id}:`, bannerError)
                      }
                      continue
                    } else {
                      console.error(`❌ Failed to save article: ${articleError.message}`)
                    }
                  }
                }
              }
              
              skippedReasons.push(`Video "${video.snippet?.title}" has insufficient transcript (${transcript?.length || 0} chars, need ${minTranscriptLength})`)
              continue
            }

            // Generate article content using OpenAI
            console.log(`🤖 Generating article for: ${video.snippet?.title || 'Unknown'}`)
            const article = await contentProcessor.generateArticle(
              video.snippet?.title || 'Untitled',
              transcript,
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

            // Create article in database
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
                    transcript_length: transcript.length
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

            console.log(`✅ Created article: ${article.title}`)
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
          error: channelError.message
        })
      }
    }

    // Update global check time
    await supabase
      .from('system_config')
      .update({ last_global_check: new Date().toISOString() })
      .eq('id', config.id)

    // Log API key status
    const keyStatus = apiManager.getKeyStatus()
    console.log(`🔑 API Key Status: ${keyStatus.totalKeys} total, current: ${keyStatus.currentKey}, failed: ${keyStatus.failedKeys.length}`)

    console.log(`🎉 Monitoring cycle complete. Created ${articlesCreated} articles`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: totalProcessed,
        articlesCreated: articlesCreated,
        results: results,
        apiKeyStatus: keyStatus,
        message: `Successfully created ${articlesCreated} articles from ${channels.length} channels${isManualRun ? ' (manual mode - latest videos)' : ''}`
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

    // Get OpenAI API key from customer settings
    const brandSettings = customer?.brand_settings as any
    const openaiApiKey = brandSettings?.ai_integrations?.find(
      (integration: any) => integration.type === 'openai'
    )?.apiKey

    if (!openaiApiKey) {
      console.log('No OpenAI API key found, skipping banner generation')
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
