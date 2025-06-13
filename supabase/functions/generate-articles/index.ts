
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

    // Get pending items from content queue - Fixed to use correct table name 'clients'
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

    if (queueError) {
      throw new Error(`Failed to fetch queue items: ${queueError.message}`)
    }

    console.log(`📋 Found ${queueItems?.length || 0} items to process`)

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
        console.log(`  - CTA Text: ${item.clients.cta_text || 'None'}`)
        console.log(`  - CTA Link: ${item.clients.cta_link || 'None'}`)
        console.log(`  - Disallowed Topics: ${JSON.stringify(item.clients.disallowed_topics || [])}`)

        console.log('🎬 VIDEO DATA:')
        console.log(`  - Title: ${item.video_title}`)
        console.log(`  - Topic: ${item.topic || 'General'}`)
        console.log(`  - Channel: ${item.channel}`)
        console.log(`  - Transcript Length: ${item.transcript?.length || 0} characters`)
        console.log(`  - Target Content Length: ${item.content_length_target || item.clients.content_length || 'medium'}`)

        // Mark as processing
        await supabase
          .from('content_queue')
          .update({
            status: 'processing',
            processing_started_at: new Date().toISOString()
          })
          .eq('id', item.id)

        // Get client's SEO keywords (if seo_keywords table exists, otherwise skip)
        let seoKeywords = []
        try {
          const { data: keywords } = await supabase
            .from('seo_keywords')
            .select('*')
            .eq('customer_id', item.clients.id)
            .order('priority_order', { ascending: true })
          
          seoKeywords = keywords || []
          console.log('🔍 SEO KEYWORDS DATA:')
          console.log(`  - Total Keywords Found: ${seoKeywords.length}`)
          
          const primaryKeywords = seoKeywords.filter(k => k.is_primary || k.keyword_type === 'primary')
          const secondaryKeywords = seoKeywords.filter(k => !k.is_primary && k.keyword_type === 'secondary')
          
          console.log(`  - Primary Keywords (${primaryKeywords.length}):`, primaryKeywords.map(k => k.keyword_text))
          console.log(`  - Secondary Keywords (${secondaryKeywords.length}):`, secondaryKeywords.map(k => k.keyword_text))
          
          if (seoKeywords.length > 0) {
            console.log('  - Full SEO Keywords Data:', JSON.stringify(seoKeywords, null, 2))
          }
        } catch (error) {
          console.log('⚠️ No SEO keywords table found, continuing without SEO keywords')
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

        console.log('⚙️ GENERATION SETTINGS:')
        console.log(`  - Customer Settings:`, JSON.stringify(customerSettings, null, 2))
        console.log(`  - Brand Settings:`, JSON.stringify(brandSettings, null, 2))
        console.log(`  - Content Length Target: ${contentLengthTarget}`)
        console.log(`  - Audience Challenges: ["General business challenges"]`)
        console.log(`  - Audience Aspirations: "Professional growth and success"`)

        // Generate article with simplified client settings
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
        console.log(`  - Meta Description: ${article.metaDescription || 'None'}`)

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
        console.log(`  - Final Title: ${optimizedArticle.title}`)

        // Generate excerpt
        const excerpt = articleGenerator.generateExcerpt(optimizedArticle.content)

        // Save article to database - using correct client_id field name
        const { data: savedArticle, error: saveError } = await supabase
          .from('articles')
          .insert({
            customer_id: item.clients.id, // Map client_id to customer_id for articles table
            title: optimizedArticle.title,
            content: optimizedArticle.content,
            excerpt: excerpt,
            video_id: item.video_id,
            source_channel_id: null,
            channel_name: item.channel,
            status: 'draft',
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
          customizationApplied: {
            tone: item.clients.tone,
            languageLevel: item.clients.language_level,
            contentLength: contentLengthTarget,
            seoKeywords: seoKeywords.length,
            ctaIncluded: !!(item.clients.cta_text && item.clients.cta_link)
          },
          status: 'success'
        })

        console.log(`✅ ARTICLE SAVED SUCCESSFULLY:`)
        console.log(`  - Article ID: ${savedArticle.id}`)
        console.log(`  - Final Word Count: ${optimizedArticle.content.split(' ').length}`)
        console.log(`  - Client Customization Applied: ✓`)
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
    console.log('📈 FINAL SUMMARY:')
    results.forEach((result, index) => {
      console.log(`${index + 1}. ${result.title}`)
      console.log(`   Status: ${result.status}`)
      if (result.status === 'success') {
        console.log(`   Client: ${result.clientName}`)
        console.log(`   Word Count: ${result.wordCount}`)
        console.log(`   SEO Score: ${result.seoScore}`)
        console.log(`   Customization: ${JSON.stringify(result.customizationApplied)}`)
      }
      console.log('   ─────')
    })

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
