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
    const previewMode = requestData.previewMode === true
    const generateFromPreview = requestData.generateFromPreview
    const previewData = requestData.previewData

    console.log(`📋 Running in ${previewMode ? 'PREVIEW' : isManualRun ? 'MANUAL' : isScheduledRun ? 'SCHEDULED' : 'AUTOMATIC'} mode`)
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
        articlesCreated: 0,
        previewsCreated: 0
      }), { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    // Handle single preview-to-article generation
    if (generateFromPreview && previewData) {
      console.log('🔄 Generating full article from approved preview...')
      
      try {
        const contentProcessor = new ContentProcessor(supabase)
        
        // Get customer data
        const { data: customer } = await supabase
          .from('customers')
          .select('*')
          .eq('id', targetCustomerId)
          .single()

        if (!customer) {
          throw new Error('Customer not found')
        }

        // Generate full article using preview data and any client feedback
        let enhancedPrompt = `Generate a full article based on this approved preview:

Title: ${previewData.suggested_title}
Summary: ${previewData.summary}
Strategic Value: ${previewData.strategic_value}

Video Title: ${previewData.video_title}
Channel: ${previewData.channel_name}`

        if (previewData.client_feedback) {
          enhancedPrompt += `\n\nClient Feedback: ${previewData.client_feedback}`
        }

        // Get video content (this would need to be fetched from the original video)
        // For now, using placeholder - in production, you'd store transcript with preview
        const videoContent = "Video transcript would be fetched here..."

        const article = await contentProcessor.generateArticle(
          previewData.suggested_title,
          videoContent,
          customer.strategy_settings || {},
          {
            channelName: previewData.channel_name,
            videoUrl: previewData.video_url,
            enhancedPrompt: enhancedPrompt
          }
        )

        if (!article) {
          throw new Error('Failed to generate article from preview')
        }

        // Create article in database
        const { data: newArticle, error: articleError } = await supabase
          .from('articles')
          .insert({
            customer_id: targetCustomerId,
            video_id: previewData.video_id,
            channel_name: previewData.channel_name,
            title: article.title,
            content: article.content,
            excerpt: article.excerpt,
            status: 'pending',
            analytics_data: {
              strategy_settings_used: customer.strategy_settings,
              generation_metadata: {
                generated_from_preview: previewData.id,
                client_feedback: previewData.client_feedback,
                generated_via: 'preview_approval'
              }
            }
          })
          .select()
          .single()

        if (articleError) {
          throw new Error(`Failed to create article: ${articleError.message}`)
        }

        console.log(`✅ Generated full article from preview: ${article.title}`)

        return new Response(JSON.stringify({
          success: true,
          articleId: newArticle.id,
          message: `Successfully generated article: ${article.title}`
        }), { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        })

      } catch (error) {
        console.error('❌ Error generating article from preview:', error)
        return new Response(JSON.stringify({ 
          success: false,
          error: error.message,
          message: 'Failed to generate article from preview'
        }), { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        })
      }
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
        articlesCreated: 0,
        previewsCreated: 0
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
        articlesCreated: 0,
        previewsCreated: 0
      }), { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      })
    }

    console.log(`📺 Found ${channels.length} channels to monitor${targetCustomerId ? ` for customer ${customerEmail}` : ''}`)

    let totalProcessed = 0
    let articlesCreated = 0
    let previewsCreated = 0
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
        let channelPreviewsCreated = 0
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

            if (previewMode) {
              // Generate preview instead of full article
              console.log(`🔍 Generating preview for: ${video.snippet?.title || 'Unknown'}`)
              
              const previewPrompt = `Based on the following video content and strategy settings, generate a strategic article preview.

Video Title: ${video.snippet?.title}
Channel: ${channel.channel_name}
Transcript: ${content.substring(0, 2000)}...

Strategy Settings: ${JSON.stringify(channel.customers?.strategy_settings, null, 2)}

Generate a response in this EXACT format (use [title] markers only, no HTML or markdown):

[title]Suggested Article Title[/title]
[A compelling, SEO-optimized title that aligns with the strategy]

[title]Summary[/title]
[3-5 sentence overview of the article's value and main content points]

[title]Why This Article is Valuable for the Client[/title]
[Personalized justification based on client goals, strategy settings, and how this content fits their business objectives]

Keep the response under 500 tokens total.`

              const previewResponse = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${openaiApiKey}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  model: 'gpt-4o-mini',
                  messages: [{ role: 'user', content: previewPrompt }],
                  max_tokens: 500,
                  temperature: 0.7
                })
              })

              if (!previewResponse.ok) {
                throw new Error(`OpenAI API error: ${previewResponse.status}`)
              }

              const previewData = await previewResponse.json()
              const previewContent = previewData.choices[0]?.message?.content || ''

              // Parse the preview response
              const titleMatch = previewContent.match(/\[title\]Suggested Article Title\[\/title\]\s*([^[]+)/)
              const summaryMatch = previewContent.match(/\[title\]Summary\[\/title\]\s*([^[]+)/)
              const valueMatch = previewContent.match(/\[title\]Why This Article is Valuable for the Client\[\/title\]\s*([^[]+)/)

              const suggestedTitle = titleMatch ? titleMatch[1].trim() : video.snippet?.title || 'Generated Article Title'
              const summary = summaryMatch ? summaryMatch[1].trim() : 'Article summary not available'
              const strategicValue = valueMatch ? valueMatch[1].trim() : 'Strategic value assessment not available'

              // Determine strategic fit
              const strategySettings = channel.customers?.strategy_settings || {}
              const fits = []
              
              if (strategySettings?.contentGoal === 'leadGeneration') fits.push('Lead Generation')
              if (strategySettings?.contentGoal === 'seoOptimization') fits.push('SEO')
              if (strategySettings?.contentGoal === 'brandBuilding') fits.push('Brand Building')
              if (content.toLowerCase().includes('tutorial') || content.toLowerCase().includes('how to')) fits.push('Educational')
              if (content.toLowerCase().includes('save time') || content.toLowerCase().includes('efficient')) fits.push('Time-saving')

              const strategicFit = fits.length > 0 ? fits.join(' + ') : 'General Content'

              // Create preview in database
              const { data: newPreview, error: previewError } = await supabase
                .from('article_previews')
                .insert({
                  customer_id: channel.customer_id,
                  video_id: video.id,
                  channel_name: channel.channel_name,
                  video_title: video.snippet?.title,
                  video_url: `https://www.youtube.com/watch?v=${video.id}`,
                  suggested_title: suggestedTitle,
                  summary: summary,
                  strategic_value: strategicValue,
                  strategic_fit: strategicFit,
                  status: 'pending'
                })
                .select()
                .single()

              if (previewError) {
                console.error(`❌ Failed to create preview for ${video.id}:`, previewError)
                skippedReasons.push(`Video "${video.snippet?.title}" failed preview creation`)
                continue
              }

              console.log(`✅ Created preview: ${suggestedTitle} for customer ${channel.customers?.email}`)
              previewsCreated++
              channelPreviewsCreated++
              totalProcessed++

            } else {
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

            }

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
          previewsCreated: channelPreviewsCreated,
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

    const runType = previewMode ? 'preview' : isManualRun ? 'manual' : isScheduledRun ? 'scheduled' : 'automatic'
    const customerInfo = targetCustomerId ? ` for customer ${customerEmail}` : ''
    console.log(`🎉 ${runType} monitoring cycle complete${customerInfo}. Created ${articlesCreated} articles and ${previewsCreated} previews`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: totalProcessed,
        articlesCreated: articlesCreated,
        previewsCreated: previewsCreated,
        results: results,
        apiKeyStatus: keyStatus,
        runType: runType,
        targetCustomer: targetCustomerId ? { id: targetCustomerId, email: customerEmail } : null,
        message: previewMode 
          ? `Successfully created ${previewsCreated} article previews from ${channels.length} channels${customerInfo} (${runType} mode)`
          : `Successfully created ${articlesCreated} articles from ${channels.length} channels${customerInfo} (${runType} mode)`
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
        articlesCreated: 0,
        previewsCreated: 0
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
