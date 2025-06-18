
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
    console.log('📝 Starting comprehensive article generation process...')

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Initialize generators
    const articleGenerator = new ArticleGenerator()
    const seoOptimizer = new SEOOptimizer(supabase)

    // Get pending items from content queue
    console.log('🔄 FETCHING PENDING QUEUE ITEMS:')
    const { data: queueItems, error: queueError } = await supabase
      .from('content_queue')
      .select(`*`)
      .eq('status', 'pending')
      .order('priority', { ascending: true })
      .order('scheduled_for', { ascending: true })
      .limit(5)

    if (queueError) {
      throw new Error(`Failed to fetch queue items: ${queueError.message}`)
    }

    console.log(`📋 Found ${queueItems?.length || 0} items to process`)

    if (!queueItems || queueItems.length === 0) {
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

        // COMPREHENSIVE CUSTOMER DATA RETRIEVAL
        console.log('🔍 FETCHING COMPLETE CUSTOMER DATA WITH ALL PARAMETERS:')
        console.log(`  - Looking for client_id: ${item.client_id}`)
        
        let customer = null
        
        // Get customer with ALL data including strategy_settings and website_analysis_data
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

        console.log('📊 COMPLETE CUSTOMER DATA ANALYSIS:')
        console.log(`  - Customer: ${customer.full_name} (${customer.email})`)
        console.log(`  - Publishing Mode: ${customer.publishing_mode}`)
        console.log(`  - Strategy Settings: ${customer.strategy_settings ? 'Present' : 'Missing'}`)
        console.log(`  - Website Analysis Data: ${customer.website_analysis_data ? 'Present' : 'Missing'}`)
        console.log(`  - Brand Settings: ${customer.brand_settings ? 'Present' : 'Missing'}`)
        console.log(`  - Audience Challenges: ${customer.audience_challenges?.length || 0} items`)
        console.log(`  - Audience Aspirations: ${customer.audience_aspirations ? 'Present' : 'Missing'}`)

        // Parse and validate strategy settings with comprehensive defaults
        const strategySettings = customer.strategy_settings || {}
        console.log('🎯 COMPLETE STRATEGY SETTINGS ANALYSIS:')
        console.log(`  - Content Goal: ${strategySettings.contentGoal || 'brandBuilding'}`)
        console.log(`  - Message Style: ${JSON.stringify(strategySettings.messageStyle || ['professional'])}`)
        console.log(`  - Communication Style: ${strategySettings.communicationStyle || 'professional'}`)
        console.log(`  - Content Depth: ${strategySettings.contentDepth || 'comprehensive'}`)
        console.log(`  - Content Length: ${strategySettings.contentLength || 'medium'}`)
        console.log(`  - Language: ${strategySettings.language || 'english'}`)
        console.log(`  - LLMO Enabled: ${strategySettings.enableLLMO || false}`)
        console.log(`  - Campaign Strategy: ${strategySettings.campaignStrategy || 'standalone'}`)
        console.log(`  - Custom Prompt: ${strategySettings.customPrompt ? 'Present' : 'None'}`)

        // Extract audience profile details
        const audienceProfile = strategySettings.audienceProfile || {}
        if (Object.keys(audienceProfile).length > 0) {
          console.log('👥 DETAILED AUDIENCE PROFILE:')
          console.log(`  - Age Group: ${audienceProfile.ageGroup || 'not specified'}`)
          console.log(`  - Gender Focus: ${audienceProfile.genderFocus || 'not specified'}`)
          console.log(`  - Income Level: ${audienceProfile.incomeLevel || 'not specified'}`)
          console.log(`  - Education: ${audienceProfile.education || 'not specified'}`)
          console.log(`  - Professional Level: ${audienceProfile.professionalLevel || 'not specified'}`)
          console.log(`  - Company Size: ${audienceProfile.companySize || 'not specified'}`)
          console.log(`  - Tech Savviness: ${audienceProfile.techSavviness || 'not specified'}`)
          console.log(`  - Lifestyle: ${audienceProfile.lifestyle || 'not specified'}`)
        }

        // Extract visual design settings
        const visualDesign = strategySettings.visualDesign || {}
        if (Object.keys(visualDesign).length > 0) {
          console.log('🎨 VISUAL DESIGN SETTINGS:')
          console.log(`  - Brand Colors: ${visualDesign.brand_color_1}, ${visualDesign.brand_color_2}`)
          console.log(`  - Design Style: ${visualDesign.design_style || 'not specified'}`)
          console.log(`  - Visual Mood: ${visualDesign.visual_mood || 'not specified'}`)
          console.log(`  - Business Industry: ${visualDesign.business_industry || 'not specified'}`)
        }

        // COMPREHENSIVE SEO KEYWORDS RETRIEVAL (User + System Generated)
        console.log('🔍 FETCHING ALL SEO KEYWORDS (USER + SYSTEM):')
        const { data: allSeoKeywords, error: keywordsError } = await supabase
          .from('seo_keywords')
          .select('*')
          .eq('customer_id', customer.id)
          .order('priority_order', { ascending: true })
        
        let seoKeywords = allSeoKeywords || []
        console.log(`  - Total SEO Keywords Found: ${seoKeywords.length}`)
        
        if (seoKeywords.length > 0) {
          const primaryKeywords = seoKeywords.filter(k => k.is_primary)
          const secondaryKeywords = seoKeywords.filter(k => !k.is_primary)
          console.log(`  - Primary Keywords: ${primaryKeywords.length}`)
          console.log(`  - Secondary Keywords: ${secondaryKeywords.length}`)
          
          primaryKeywords.forEach((keyword, index) => {
            console.log(`    P${index + 1}: "${keyword.keyword_text}" (${keyword.keyword_type || 'primary'})`)
          })
          
          secondaryKeywords.slice(0, 5).forEach((keyword, index) => {
            console.log(`    S${index + 1}: "${keyword.keyword_text}" (${keyword.keyword_type || 'secondary'})`)
          })
        }

        // WEBSITE ANALYSIS DATA EXTRACTION (System-Generated Insights)
        const websiteAnalysisData = customer.website_analysis_data || {}
        console.log('🌐 WEBSITE ANALYSIS DATA (SYSTEM-GENERATED):')
        
        // Extract AI-generated strategy suggestions
        let aiStrategySuggestions = {}
        if (websiteAnalysisData.ai_strategy) {
          aiStrategySuggestions = websiteAnalysisData.ai_strategy
          console.log(`  - AI Strategy Available: Yes`)
          console.log(`  - Suggested Content Types: ${aiStrategySuggestions.content_types?.join(', ') || 'none'}`)
          console.log(`  - Suggested Topics: ${aiStrategySuggestions.content_topics?.slice(0, 3).join(', ') || 'none'}`)
          console.log(`  - Target Audience: ${aiStrategySuggestions.target_audience || 'not specified'}`)
        }

        // Extract brand analysis
        let brandAnalysis = {}
        if (websiteAnalysisData.brand_analysis) {
          brandAnalysis = websiteAnalysisData.brand_analysis
          console.log(`  - Brand Analysis Available: Yes`)
          console.log(`  - Brand Tone: ${brandAnalysis.tone || 'not specified'}`)
          console.log(`  - Industry: ${brandAnalysis.industry || 'not specified'}`)
          console.log(`  - Brand Values: ${brandAnalysis.values?.slice(0, 3).join(', ') || 'none'}`)
        }

        // Extract color palette from website analysis
        let extractedColors = []
        if (websiteAnalysisData.colors) {
          extractedColors = websiteAnalysisData.colors
          console.log(`  - Website Colors Extracted: ${extractedColors.length} colors`)
          if (extractedColors.length > 0) {
            console.log(`    Primary Colors: ${extractedColors.slice(0, 3).join(', ')}`)
          }
        }

        // COMPREHENSIVE CUSTOMER SETTINGS OBJECT
        const comprehensiveCustomerSettings = {
          // Strategy Settings (User Input)
          contentGoal: strategySettings.contentGoal || 'brandBuilding',
          messageStyle: strategySettings.messageStyle || ['professional'],
          communicationStyle: strategySettings.communicationStyle || 'professional',
          contentDepth: strategySettings.contentDepth || 'comprehensive',
          contentLength: strategySettings.contentLength || 'medium',
          language: strategySettings.language || 'english',
          campaignStrategy: strategySettings.campaignStrategy || 'standalone',
          enableLLMO: strategySettings.enableLLMO || false,
          customPrompt: strategySettings.customPrompt || '',
          
          // Audience Profile (User Input)
          audienceProfile: audienceProfile,
          
          // Visual Design (User Input)
          visualDesign: visualDesign,
          
          // System-Generated Website Analysis
          aiStrategySuggestions: aiStrategySuggestions,
          brandAnalysis: brandAnalysis,
          extractedColors: extractedColors,
          websiteAnalysisAvailable: Object.keys(websiteAnalysisData).length > 0
        }

        // Brand settings with website analysis integration
        const enhancedBrandSettings = {
          ...(customer.brand_settings || {}),
          // Merge website analysis colors if no brand colors are set
          brand_colors: customer.brand_settings?.brand_colors || extractedColors.slice(0, 4),
          // Use website analysis tone if no brand tone is set
          brand_tone: customer.brand_settings?.brand_tone || brandAnalysis.tone,
          // Use website analysis industry if not set
          industry: customer.brand_settings?.industry || brandAnalysis.industry
        }

        // Enhanced audience data
        const enhancedAudienceData = {
          challenges: customer.audience_challenges || ['General business challenges'],
          aspirations: customer.audience_aspirations || 'Professional growth and success',
          // Add AI-suggested target audience if available
          aiSuggestedAudience: aiStrategySuggestions.target_audience || null
        }

        console.log('🚀 GENERATING ARTICLE WITH COMPLETE INTEGRATION:')
        console.log(`  - Strategy Parameters: ${Object.keys(comprehensiveCustomerSettings).length}`)
        console.log(`  - SEO Keywords: ${seoKeywords.length}`)
        console.log(`  - Website Analysis Integration: ${comprehensiveCustomerSettings.websiteAnalysisAvailable ? 'Yes' : 'No'}`)
        console.log(`  - Brand Settings Enhanced: ${Object.keys(enhancedBrandSettings).length} parameters`)
        console.log(`  - AI Strategy Suggestions: ${Object.keys(aiStrategySuggestions).length} items`)

        // Generate article with ALL parameters
        const article = await articleGenerator.generateArticle({
          videoTitle: item.video_title,
          transcript: item.transcript,
          topic: item.topic,
          customerSettings: comprehensiveCustomerSettings,
          audienceChallenges: enhancedAudienceData.challenges,
          audienceAspirations: enhancedAudienceData.aspirations,
          brandSettings: enhancedBrandSettings,
          seoKeywords: seoKeywords,
          contentLengthTarget: strategySettings.contentLength || 'medium',
          // Additional system-provided data
          websiteAnalysisData: websiteAnalysisData,
          aiStrategySuggestions: aiStrategySuggestions,
          brandAnalysis: brandAnalysis
        })

        if (!article) {
          throw new Error('Failed to generate article content')
        }

        console.log('✅ COMPREHENSIVE ARTICLE GENERATED:')
        console.log(`  - Title: ${article.title}`)
        console.log(`  - Content Length: ${article.content?.length || 0} characters`)
        console.log(`  - Strategy Integration: Complete`)
        console.log(`  - Website Analysis Integration: ${comprehensiveCustomerSettings.websiteAnalysisAvailable ? 'Applied' : 'Not Available'}`)

        // Optimize for SEO with all keywords
        const optimizedArticle = await seoOptimizer.optimizeArticle(
          article,
          seoKeywords,
          comprehensiveCustomerSettings
        )

        // Generate excerpt
        const excerpt = articleGenerator.generateExcerpt(optimizedArticle.content)

        // Save article with comprehensive analytics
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
              
              // Complete strategy tracking
              strategy_settings_used: {
                contentGoal: comprehensiveCustomerSettings.contentGoal,
                messageStyle: comprehensiveCustomerSettings.messageStyle,
                communicationStyle: comprehensiveCustomerSettings.communicationStyle,
                contentDepth: comprehensiveCustomerSettings.contentDepth,
                contentLength: comprehensiveCustomerSettings.contentLength,
                language: comprehensiveCustomerSettings.language,
                campaignStrategy: comprehensiveCustomerSettings.campaignStrategy,
                enableLLMO: comprehensiveCustomerSettings.enableLLMO,
                customPrompt: comprehensiveCustomerSettings.customPrompt,
                audienceProfile: comprehensiveCustomerSettings.audienceProfile,
                visualDesign: comprehensiveCustomerSettings.visualDesign
              },
              
              // Enhanced brand settings tracking
              brand_settings_used: enhancedBrandSettings,
              
              // Enhanced audience data tracking
              audience_data_used: enhancedAudienceData,
              
              // SEO keywords tracking
              seo_keywords_used: {
                total_count: seoKeywords.length,
                primary_keywords: seoKeywords.filter(k => k.is_primary).map(k => k.keyword_text),
                secondary_keywords: seoKeywords.filter(k => !k.is_primary).slice(0, 8).map(k => k.keyword_text)
              },
              
              // Website analysis integration tracking
              website_analysis_integration: {
                available: comprehensiveCustomerSettings.websiteAnalysisAvailable,
                ai_strategy_applied: Object.keys(aiStrategySuggestions).length > 0,
                brand_analysis_applied: Object.keys(brandAnalysis).length > 0,
                colors_extracted: extractedColors.length,
                content_suggestions_used: aiStrategySuggestions.content_types?.length || 0
              },
              
              // System metadata
              generation_metadata: {
                customer_parameters_count: Object.keys(strategySettings).length,
                system_parameters_count: Object.keys(websiteAnalysisData).length,
                total_integration_score: (
                  (Object.keys(strategySettings).length > 0 ? 30 : 0) +
                  (seoKeywords.length > 0 ? 25 : 0) +
                  (Object.keys(websiteAnalysisData).length > 0 ? 25 : 0) +
                  (customer.audience_challenges?.length > 0 ? 20 : 0)
                ),
                strategy_version: 'v3_comprehensive_integration'
              }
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
          integrationDetails: {
            strategySettingsUsed: Object.keys(strategySettings).length,
            seoKeywordsUsed: seoKeywords.length,
            websiteAnalysisApplied: comprehensiveCustomerSettings.websiteAnalysisAvailable,
            aiSuggestionsUsed: Object.keys(aiStrategySuggestions).length,
            brandAnalysisApplied: Object.keys(brandAnalysis).length
          },
          status: 'success'
        })

        console.log(`✅ COMPREHENSIVE ARTICLE SAVED:`)
        console.log(`  - Article ID: ${savedArticle.id}`)
        console.log(`  - Customer Parameters Used: ${Object.keys(strategySettings).length}`)
        console.log(`  - System Parameters Used: ${Object.keys(websiteAnalysisData).length}`)
        console.log(`  - SEO Keywords Applied: ${seoKeywords.length}`)
        console.log(`  - Website Analysis Applied: ${comprehensiveCustomerSettings.websiteAnalysisAvailable ? 'Yes' : 'No'}`)
        console.log(`  - Total Integration Score: ${savedArticle.analytics_data.generation_metadata.total_integration_score}%`)
        console.log(`═══════════════════════════════════════════════════════════════`)

      } catch (error) {
        console.error(`❌ Error processing item ${item.id}:`, error)
        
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

    console.log(`🎉 Comprehensive article generation complete. Processed ${processed} articles with full parameter integration`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: processed,
        results: results,
        summary: {
          total_processed: processed,
          integration_level: 'comprehensive',
          parameters_included: [
            'customer_strategy_settings',
            'audience_profile',
            'visual_design',
            'seo_keywords',
            'website_analysis_data',
            'ai_strategy_suggestions',
            'brand_analysis',
            'extracted_colors'
          ]
        },
        message: `Successfully generated ${processed} articles with comprehensive customer and system parameter integration`
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ Comprehensive article generation failed:', error)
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
