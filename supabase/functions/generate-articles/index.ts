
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

    // Get pending items from content queue - Enhanced query with detailed logging
    console.log('🔄 FETCHING PENDING QUEUE ITEMS WITH CLIENTS:')
    const { data: queueItems, error: queueError } = await supabase
      .from('content_queue')
      .select(`
        *,
        clients!inner(
          id, email, name, wordpress_url, wordpress_username,
          tone, language_level, content_length,
          cta_text, cta_link, disallowed_topics
        )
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
        console.log('📊 CLIENT DATA BEING USED:')
        console.log(`  - Client: ${item.clients.name} (${item.clients.email})`)
        console.log(`  - Tone: ${item.clients.tone || 'professional'}`)
        console.log(`  - Language Level: ${item.clients.language_level || 'intermediate'}`)
        console.log(`  - Content Length: ${item.clients.content_length || 'medium'}`)

        // Mark as processing
        await supabase
          .from('content_queue')
          .update({
            status: 'processing',
            processing_started_at: new Date().toISOString()
          })
          .eq('id', item.id)

        // CRITICAL FIX: Find or create corresponding customer record
        console.log('🔍 LOOKING FOR CUSTOMER RECORD:')
        console.log(`  - Looking for client email: ${item.clients.email}`)
        
        let customerId = null
        
        // First, try to find existing customer by email
        const { data: existingCustomer, error: customerError } = await supabase
          .from('customers')
          .select('id')
          .eq('email', item.clients.email)
          .maybeSingle()

        if (customerError) {
          console.error('❌ Error looking up customer:', customerError)
        }

        if (existingCustomer) {
          customerId = existingCustomer.id
          console.log(`✅ Found existing customer: ${customerId}`)
        } else {
          // Create new customer record from client data
          console.log('📝 Creating new customer record from client data')
          const { data: newCustomer, error: createError } = await supabase
            .from('customers')
            .insert({
              email: item.clients.email,
              full_name: item.clients.name,
              // Generate a user_id for this customer - using the client_id as reference
              user_id: item.client_id
            })
            .select('id')
            .single()

          if (createError) {
            console.error('❌ Error creating customer:', createError)
            throw new Error(`Failed to create customer record: ${createError.message}`)
          }

          customerId = newCustomer.id
          console.log(`✅ Created new customer: ${customerId}`)
        }

        // Get client's SEO keywords
        let seoKeywords = []
        try {
          const { data: keywords } = await supabase
            .from('seo_keywords')
            .select('*')
            .eq('customer_id', customerId) // Use the actual customer ID
            .order('priority_order', { ascending: true })
          
          seoKeywords = keywords || []
          console.log('🔍 SEO KEYWORDS DATA:')
          console.log(`  - Total Keywords Found: ${seoKeywords.length}`)
        } catch (error) {
          console.log('⚠️ No SEO keywords found for this customer')
        }

        // Prepare customer settings object
        const customerSettings = {
          communicationStyle: item.clients.tone || 'professional',
          contentDepth: 'comprehensive',
          language: item.clients.language_level || 'intermediate',
          messageStyle: [item.clients.tone || 'professional']
        }

        const brandSettings = {
          ctaText: item.clients.cta_text,
          ctaLink: item.clients.cta_link
        }

        const contentLengthTarget = item.content_length_target || item.clients.content_length || 'medium'

        // Generate article
        console.log(`🤖 Generating article for: ${item.video_title}`)
        const article = await articleGenerator.generateArticle({
          videoTitle: item.video_title,
          transcript: item.transcript,
          topic: item.topic,
          customerSettings: customerSettings,
          audienceChallenges: ['General business challenges'],
          audienceAspirations: 'Professional growth and success',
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
          {
            communicationStyle: item.clients.tone || 'professional',
            contentDepth: 'comprehensive'
          }
        )

        console.log('🎯 SEO OPTIMIZATION COMPLETE:')
        console.log(`  - SEO Score: ${optimizedArticle.seoScore || 0}`)

        // Generate excerpt
        const excerpt = articleGenerator.generateExcerpt(optimizedArticle.content)

        // Save article to database - FIXED: Using the correct customer_id
        console.log('💾 SAVING ARTICLE TO DATABASE:')
        console.log(`  - Using customer_id: ${customerId}`)
        console.log(`  - Article title: ${optimizedArticle.title}`)
        
        const { data: savedArticle, error: saveError } = await supabase
          .from('articles')
          .insert({
            customer_id: customerId, // FIXED: Use the actual customer ID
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
              client_settings_used: {
                tone: item.clients.tone,
                language_level: item.clients.language_level,
                content_length: contentLengthTarget,
                cta_text: item.clients.cta_text,
                cta_link: item.clients.cta_link
              },
              seo_keywords_used: seoKeywords.length,
              customization_applied: true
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
          clientName: item.clients.name,
          customerId: customerId,
          status: 'success'
        })

        console.log(`✅ ARTICLE SAVED SUCCESSFULLY:`)
        console.log(`  - Article ID: ${savedArticle.id}`)
        console.log(`  - Customer ID: ${customerId}`)
        console.log(`  - Final Word Count: ${optimizedArticle.content.split(' ').length}`)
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

    console.log(`🎉 Article generation complete. Processed ${processed} articles`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: processed,
        results: results,
        message: `Successfully generated ${processed} articles with full customization`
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
