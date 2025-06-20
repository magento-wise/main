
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

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Initialize managers
    const apiManager = new YouTubeApiManager(supabase)
    const transcriptExtractor = new TranscriptExtractor(apiManager)
    const contentProcessor = new ContentProcessor(supabase)

    // Get system configuration
    const { data: config } = await supabase
      .from('system_config')
      .select('*')
      .single()

    if (!config?.enable_auto_monitoring) {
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

    console.log(`📺 Found ${channels?.length || 0} channels to monitor`)

    let totalProcessed = 0
    let articlesCreated = 0
    const results = []

    // Process each channel
    for (const channel of channels || []) {
      try {
        console.log(`🔍 Monitoring channel: ${channel.channel_name}`)
        
        // Get recent videos from channel
        const videos = await apiManager.getRecentVideos(
          channel.channel_id,
          channel.last_checked_at,
          channel.min_views_threshold || 1000
        )

        console.log(`📹 Found ${videos.length} new videos for ${channel.channel_name}`)

        // Process each video
        for (const video of videos) {
          try {
            // Check if already processed
            const { data: existing } = await supabase
              .from('articles')
              .select('id')
              .eq('video_id', video.id)
              .eq('customer_id', channel.customer_id)
              .single()

            if (existing) {
              console.log(`⏭️ Video ${video.id} already processed`)
              continue
            }

            // Extract transcript
            console.log(`📝 Extracting transcript for video: ${video.title}`)
            const transcript = await transcriptExtractor.extractTranscript(video.id)

            if (!transcript || transcript.length < 500) {
              console.log(`⚠️ Transcript too short or unavailable for ${video.id}`)
              continue
            }

            // Generate article content using OpenAI
            const article = await contentProcessor.generateArticle(
              video.title,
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
              continue
            }

            console.log(`✅ Created article: ${article.title}`)
            articlesCreated++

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
            continue
          }
        }

        // Update channel last checked time and last video processed
        const latestVideo = videos[0]
        await supabase
          .from('youtube_channels')
          .update({
            last_checked_at: new Date().toISOString(),
            last_video_processed: latestVideo?.id || channel.last_video_processed,
            articles_generated: (channel.articles_generated || 0) + videos.length
          })
          .eq('id', channel.id)

        results.push({
          channel: channel.channel_name,
          videosFound: videos.length,
          articlesCreated: videos.length
        })

      } catch (channelError) {
        console.error(`❌ Error processing channel ${channel.channel_name}:`, channelError)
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

    console.log(`🎉 Monitoring cycle complete. Created ${articlesCreated} articles`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: totalProcessed,
        articlesCreated: articlesCreated,
        results: results,
        message: `Successfully created ${articlesCreated} articles from ${channels?.length || 0} channels`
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
        success: false 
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
