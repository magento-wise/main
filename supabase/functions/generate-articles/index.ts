
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { ArticleGenerator } from './article-generator.ts'
import { SEOOptimizer } from './seo-optimizer.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('📝 Starting article generation process...')

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Initialize generators
    const articleGenerator = new ArticleGenerator()
    const seoOptimizer = new SEOOptimizer(supabase)

    // Enhanced logging for debugging - First check what's in the content_queue table
    console.log('🔍 DEBUGGING CONTENT QUEUE:')
    const { data: allQueueItems, error: allQueueError } = await supabase
      .from('content_queue')
      .select('id, video_title, status, client_id, created_at')
      .order('created_at', { ascending: false })

    if (allQueueError) {
      console.error('❌ Error fetching all queue items:', allQueueError)
    } else {
      console.log(`📊 Total items in content_queue: ${allQueueItems?.length || 0}`)
      if (allQueueItems && allQueueItems.length > 0) {
        console.log('📋 All queue items:')
        allQueueItems.forEach((item, index) => {
          console.log(`  ${index + 1}. ID: ${item.id}, Title: ${item.video_title}, Status: ${item.status}, Client: ${item.client_id?.substring(0, 8)}`)
        })
      }
    }

    // Get pending items from content queue with customer strategy settings
    console.log('🔄 FETCHING PENDING QUEUE ITEMS WITH FULL CUSTOMER STRATEGY:')
    const { data: queueItems, error: queueError } = await supabase
      .from('content_queue')
      .select(`
        *
      `)
      .eq('status', 'pending')
      .order('priority', { ascending: true })
      .order('scheduled_for', { ascending: true })
      .limit(5) // Process 5 at a time

    console.log('📊 QUEUE QUERY RESULTS:')
    console.log(`  - Query Error: ${queueError ? queueError.message : 'None'}`)
    console.log(`  - Items Found: ${queueItems?.length || 0}`)

    if (queueError) {
      throw new Error(`Failed to fetch queue items: ${queueError.message}`)
    }

    console.log(`📋 Found ${queueItems?.length || 0} items to process`)

    if (!queueItems || queueItems.length === 0) {
      console.log('🔍 NO PENDING ITEMS FOUND')
      return new Response(
        JSON.stringify({
          success: true,
          processed: 0,
          results: [],
          message: 'No pending items found in queue'
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    let processed = 0
    const results = []

    for (const item of queueItems || []) {
      try {
        console.log(`🔄 Processing: ${item.video_title}`)

        // Mark as processing
        await supabase
          .from('content_queue')
          .update({
            status: 'processing',
            processing_started_at: new Date().toISOString()
          })
          .eq('id', item.id)

        // FIXED: Get customer data with complete strategy settings
        console.log('🔍 FETCHING COMPLETE CUSTOMER DATA:')
        console.log(`  - Looking for client_id: ${item.client_id}`)
        
        let customer = null
        
        // First, try to find customer by client_id (which should be user_id)
        const { data: customerByUserId, error: customerError1 } = await supabase
          .from('customers')
          .select('*')
          .eq('user_id', item.client_id)
          .maybeSingle()

        if (customerError1) {
          console.error('❌ Error looking up customer by user_id:', customerError1)
        }

        if (customerByUserId) {
          customer = customerByUserId
          console.log(`✅ Found customer by user_id: ${customer.id}`)
        } else {
          // Fallback: try to find by customer id directly
          const { data: customerById, error: customerError2 } = await supabase
            .from('customers')
            .select('*')
            .eq('id', item.client_id)
            .maybeSingle()

          if (customerError2) {
            console.error('❌ Error looking up customer by id:', customerError2)
          }

          if (customerById) {
            customer = customerById
            console.log(`✅ Found customer by id: ${customer.id}`)
          }
        }

        if (!customer) {
          console.error('❌ No customer found for client_id:', item.client_id)
          throw new Error(`Customer not found for client_id: ${item.client_id}`)
        }

        console.log('📊 COMPLETE CUSTOMER STRATEGY DATA:')
        console.log(`  - Customer: ${customer.full_name} (${customer.email})`)
        console.log(`  - Publishing Mode: ${customer.publishing_mode}`)
        console.log(`  - Strategy Settings: ${customer.strategy_settings ? 'Present' : 'Missing'}`)

        // Parse strategy settings with defaults
        const strategySettings = customer.strategy_settings || {}
        console.log('🎯 PARSED STRATEGY SETTINGS:')
        console.log(`  - Content Goal: ${strategySettings.contentGoal || 'brandBuilding'}`)
        console.log(`  - Message Style: ${JSON.stringify(strategySettings.messageStyle || ['professional'])}`)
        console.log(`  - Communication Style: ${strategySettings.communicationStyle || 'professional'}`)
        console.log(`  - Content Depth: ${strategySettings.contentDepth || 'comprehensive'}`)
        console.log(`  - Content Length: ${strategySettings.contentLength || 'medium'}`)
        console.log(`  - Language: ${strategySettings.language || 'english'}`)
        console.log(`  - LLMO Enabled: ${strategySettings.enableLLMO || false}`)
        console.log(`  - Campaign Strategy: ${strategySettings.campaignStrategy || 'standalone'}`)
        console.log(`  - Custom Prompt: ${strategySettings.customPrompt ? 'Present' : 'None'}`)

        // Log audience profile if available
        if (strategySettings.audienceProfile) {
          console.log('👥 AUDIENCE PROFILE:')
          console.log(`  - Age Group: ${strategySettings.audienceProfile.ageGroup}`)
          console.log(`  - Gender Focus: ${strategySettings.audienceProfile.genderFocus}`)
          console.log(`  - Income Level: ${strategySettings.audienceProfile.incomeLevel}`)
          console.log(`  - Education: ${strategySettings.audienceProfile.education}`)
          console.log(`  - Professional Level: ${strategySettings.audienceProfile.professionalLevel}`)
          console.log(`  - Company Size: ${strategySettings.audienceProfile.companySize}`)
          console.log(`  - Tech Savviness: ${strategySettings.audienceProfile.techSavviness}`)
          console.log(`  - Lifestyle: ${strategySettings.audienceProfile.lifestyle}`)
        }

        // Get client's SEO keywords
        let seoKeywords = []
        try {
          const { data: keywords } = await supabase
            .from('seo_keywords')
            .select('*')
            .eq('customer_id', customer.id)
            .order('priority_order', { ascending: true })
          
          seoKeywords = keywords || []
          console.log('🔍 SEO KEYWORDS DATA:')
          console.log(`  - Total Keywords Found: ${seoKeywords.length}`)
        } catch (error) {
          console.log('⚠️ No SEO keywords found for this customer')
        }

        // Prepare comprehensive customer settings object using strategy_settings
        const customerSettings = {
          communicationStyle: strategySettings.communicationStyle || 'professional',
          contentDepth: strategySettings.contentDepth || 'comprehensive',
          language: strategySettings.language || 'english',
          messageStyle: strategySettings.messageStyle || ['professional'],
          contentGoal: strategySettings.contentGoal || 'brandBuilding',
          campaignStrategy: strategySettings.campaignStrategy || 'standalone',
          audienceProfile: strategySettings.audienceProfile || {},
          customPrompt: strategySettings.customPrompt || '',
          enableLLMO: strategySettings.enableLLMO || false
        }

        // Prepare brand settings
        const brandSettings = customer.brand_settings || {}

        // Get content length target from strategy settings or fallback to customer data
        const contentLengthTarget = strategySettings.contentLength || 'medium'

        // Prepare audience data from customer
        const audienceChallenges = customer.audience_challenges || ['General business challenges']
        const audienceAspirations = customer.audience_aspirations || 'Professional growth and success'

        console.log('🚀 GENERATING ARTICLE WITH COMPLETE STRATEGY:')
        console.log(`  - Using Strategy Settings: ${Object.keys(customerSettings).length} parameters`)
        console.log(`  - Content Length Target: ${contentLengthTarget}`)
        console.log(`  - Brand Settings: ${Object.keys(brandSettings).length} parameters`)
        console.log(`  - Audience Challenges: ${audienceChallenges.length} items`)
        console.log(`  - SEO Keywords: ${seoKeywords.length} keywords`)

        // Generate article
        console.log(`🤖 Generating article for: ${item.video_title}`)
        const article = await articleGenerator.generateArticle({
          videoTitle: item.video_title,
          transcript: item.transcript,
          topic: item.topic,
          customerSettings: customerSettings,
          audienceChallenges: audienceChallenges,
          audienceAspirations: audienceAspirations,
          brandSettings: brandSettings,
          seoKeywords: seoKeywords,
          contentLengthTarget: contentLengthTarget
        })

        if (!article) {
          throw new Error('Failed to generate article content')
        }

        console.log('✅ ARTICLE GENERATED:')
        console.log(`  - Title: ${article.title}`)
        console.log(`  - Content Length: ${article.content?.length || 0} characters`)

        // Optimize for SEO
        const optimizedArticle = await seoOptimizer.optimizeArticle(
          article,
          seoKeywords,
          customerSettings
        )

        console.log('🎯 SEO OPTIMIZATION COMPLETE:')
        console.log(`  - SEO Score: ${optimizedArticle.seoScore || 0}`)

        // Generate excerpt
        const excerpt = articleGenerator.generateExcerpt(optimizedArticle.content)

        // Save article to database with comprehensive analytics
        console.log('💾 SAVING ARTICLE TO DATABASE:')
        console.log(`  - Using customer_id: ${customer.id}`)
        console.log(`  - Article title: ${optimizedArticle.title}`)
        
        const { data: savedArticle, error: saveError } = await supabase
          .from('articles')
          .insert({
            customer_id: customer.id,
            title: optimizedArticle.title,
            content: optimizedArticle.content,
            excerpt: excerpt,
            video_id: item.video_id,
            source_channel_id: null,
            channel_name: item.channel,
            status: 'pending',
            analytics_data: {
              source_video_views: item.video_views,
              source_video_url: item.video_url,
              generated_at: new Date().toISOString(),
              seo_score: optimizedArticle.seoScore || 0,
              word_count: optimizedArticle.content.split(' ').length,
              strategy_settings_used: {
                contentGoal: customerSettings.contentGoal,
                messageStyle: customerSettings.messageStyle,
                communicationStyle: customerSettings.communicationStyle,
                contentDepth: customerSettings.contentDepth,
                contentLength: contentLengthTarget,
                language: customerSettings.language,
                campaignStrategy: customerSettings.campaignStrategy,
                enableLLMO: customerSettings.enableLLMO,
                audienceProfile: customerSettings.audienceProfile,
                customPrompt: customerSettings.customPrompt
              },
              brand_settings_used: brandSettings,
              audience_data_used: {
                challenges: audienceChallenges,
                aspirations: audienceAspirations
              },
              seo_keywords_used: seoKeywords.length,
              customization_applied: true,
              strategy_version: 'v2_complete'
            }
          })
          .select()
          .single()

        if (saveError) {
          console.error('❌ SAVE ERROR DETAILS:', saveError)
          throw new Error(`Failed to save article: ${saveError.message}`)
        }

        // Update content queue status
        await supabase
          .from('content_queue')
          .update({
            status: 'completed',
            processed_at: new Date().toISOString()
          })
          .eq('id', item.id)

        processed++
        results.push({
          queueId: item.id,
          articleId: savedArticle.id,
          title: optimizedArticle.title,
          wordCount: optimizedArticle.content.split(' ').length,
          seoScore: optimizedArticle.seoScore || 0,
          customerName: customer.full_name,
          customerId: customer.id,
          strategyUsed: customerSettings,
          status: 'success'
        })

        console.log(`✅ ARTICLE SAVED SUCCESSFULLY:`)
        console.log(`  - Article ID: ${savedArticle.id}`)
        console.log(`  - Customer ID: ${customer.id}`)
        console.log(`  - Final Word Count: ${optimizedArticle.content.split(' ').length}`)
        console.log(`  - Strategy Applied: Complete customer strategy used`)
        console.log(`─────────────────────────────────────────`)

      } catch (error) {
        console.error(`❌ Error processing item ${item.id}:`, error)
        
        // Update queue with error
        await supabase
          .from('content_queue')
          .update({
            status: 'error',
            error_details: { 
              message: error.message,
              timestamp: new Date().toISOString(),
              retry_count: (item.retry_count || 0) + 1
            },
            retry_count: (item.retry_count || 0) + 1
          })
          .eq('id', item.id)

        results.push({
          queueId: item.id,
          title: item.video_title,
          status: 'error',
          error: error.message
        })
      }
    }

    console.log(`🎉 Article generation complete. Processed ${processed} articles with complete strategy integration`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: processed,
        results: results,
        message: `Successfully generated ${processed} articles with complete customer strategy integration`
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ Article generation failed:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to generate articles',
        success: false 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
