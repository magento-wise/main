
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0'
import { scrapeWebsiteContent, createBasicAnalysisFromUrl } from './scraper.ts'
import { generateContentStrategy } from './ai-strategy.ts'
import { saveSeoKeywords } from './database.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { websiteUrl, customerId } = await req.json()
    
    if (!websiteUrl || !customerId) {
      return new Response(
        JSON.stringify({ error: 'Website URL and customer ID are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('🔍 Starting website analysis for:', websiteUrl)

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get customer data including AI integrations
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .single()

    if (customerError) {
      throw new Error(`Failed to fetch customer: ${customerError.message}`)
    }

    // Check if any AI API key is configured
    const aiIntegrations = customer.brand_settings?.ai_integrations || [];
    const hasOpenAI = aiIntegrations.some((integration: any) => integration.type === 'openai') || Deno.env.get('OPENAI_API_KEY');
    const hasAnthropic = aiIntegrations.some((integration: any) => integration.type === 'anthropic');
    const hasGemini = aiIntegrations.some((integration: any) => integration.type === 'gemini');
    const hasDeepSeek = aiIntegrations.some((integration: any) => integration.type === 'deepseek');
    const hasXAI = aiIntegrations.some((integration: any) => integration.type === 'xai');
    
    if (!hasOpenAI && !hasAnthropic && !hasGemini && !hasDeepSeek && !hasXAI) {
      console.error('❌ No AI API key configured')
      return new Response(
        JSON.stringify({ 
          error: 'No AI API key is configured. Please set up an AI integration (OpenAI, Anthropic, Gemini, DeepSeek, or xAI) in your AI Integrations settings.',
          success: false 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Try to scrape website data, fallback to basic analysis if it fails
    let scrapedData;
    try {
      console.log('🌐 Attempting to scrape website content...')
      scrapedData = await scrapeWebsiteContent(websiteUrl)
      console.log('✅ Website content scraped successfully')
    } catch (scrapeError) {
      console.log('⚠️ Website scraping failed, creating basic analysis:', scrapeError.message)
      scrapedData = await createBasicAnalysisFromUrl(websiteUrl)
      scrapedData.isBasicAnalysis = true
    }
    
    // Generate AI strategy
    console.log('🤖 Generating strategy with AI...')
    const strategy = await generateContentStrategy(scrapedData, websiteUrl, customer)
    
    // Save SEO keywords to database with better error handling
    if (strategy.seo_keywords && Array.isArray(strategy.seo_keywords) && strategy.seo_keywords.length > 0) {
      try {
        await saveSeoKeywords(supabase, customerId, strategy.seo_keywords)
        console.log(`✅ Generated ${strategy.seo_keywords.length} SEO keywords`)
      } catch (keywordError) {
        console.error('⚠️ Failed to save SEO keywords:', keywordError)
        // Don't fail the entire analysis, just log the error
      }
    }

    // Save website analysis data to customer record for advanced settings suggestions
    const { error: updateError } = await supabase
      .from('customers')
      .update({
        website_analysis_data: {
          domain: scrapedData.domain,
          title: scrapedData.title,
          metaDescription: scrapedData.metaDescription,
          headings: scrapedData.headings,
          paragraphs: scrapedData.paragraphs,
          ctaButtons: scrapedData.ctaButtons,
          metaKeywords: scrapedData.metaKeywords,
          wordCount: scrapedData.wordCount,
          isBasicAnalysis: scrapedData.isBasicAnalysis || false,
          analyzedAt: new Date().toISOString()
        },
        updated_at: new Date().toISOString()
      })
      .eq('id', customerId)

    if (updateError) {
      console.error('Warning: Failed to save analysis data:', updateError)
      // Don't throw here as the main analysis succeeded
    }

    console.log('✅ Analysis completed successfully')

    // Determine which AI provider was used
    let aiProvider = 'AI';
    if (hasAnthropic) aiProvider = 'Claude';
    else if (hasXAI) aiProvider = 'Grok';
    else if (hasDeepSeek) aiProvider = 'DeepSeek';
    else if (hasGemini) aiProvider = 'Gemini';
    else if (hasOpenAI) aiProvider = 'ChatGPT';
    
    return new Response(
      JSON.stringify({
        success: true,
        strategy,
        websiteData: {
          domain: scrapedData.domain,
          title: scrapedData.title,
          wordCount: scrapedData.wordCount,
          isBasicAnalysis: scrapedData.isBasicAnalysis || false,
          aiProvider
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ Analysis failed:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to analyze website',
        success: false 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
