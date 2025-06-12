
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { isValidUrl } from './utils.ts';
import { scrapeWebsiteContent, createBasicAnalysisFromUrl } from './scraper.ts';
import { generateContentStrategy } from './ai-strategy.ts';
import { saveSeoKeywords } from './database.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    // Get request data
    const { websiteUrl, customerId } = await req.json();

    // Input validation
    if (!websiteUrl || !customerId) {
      return new Response(
        JSON.stringify({ error: 'Website URL and customer ID are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate URL
    if (!isValidUrl(websiteUrl)) {
      return new Response(
        JSON.stringify({ error: 'Invalid URL provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if customer exists in the customers table
    const { data: customer, error: customerError } = await supabaseClient
      .from('customers')
      .select('id, full_name, strategy_settings')
      .eq('id', customerId)
      .single();

    if (customerError || !customer) {
      console.error('Customer lookup error:', customerError);
      return new Response(
        JSON.stringify({ error: 'Customer not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Step 1: Attempt to scrape website content
    console.log('🔍 Starting website analysis for:', websiteUrl);
    let scrapedData;
    let isBasicAnalysis = false;

    try {
      scrapedData = await scrapeWebsiteContent(websiteUrl);
    } catch (scrapeError) {
      console.warn('⚠️ Website scraping failed, using basic analysis:', scrapeError.message);
      
      // If scraping fails, create basic data from URL analysis
      scrapedData = await createBasicAnalysisFromUrl(websiteUrl);
      isBasicAnalysis = true;
    }

    // Step 2: Generate strategy with AI (including SEO keywords)
    console.log('🤖 Generating strategy with AI...');
    const strategy = await generateContentStrategy(scrapedData, websiteUrl, customer, isBasicAnalysis);

    // Step 3: Save SEO keywords to database if they were generated
    if (strategy.seo_keywords && strategy.seo_keywords.length > 0) {
      await saveSeoKeywords(supabaseClient, customerId, strategy.seo_keywords);
    }

    return new Response(
      JSON.stringify({
        success: true,
        strategy: strategy,
        websiteData: {
          url: websiteUrl,
          title: scrapedData.title,
          description: scrapedData.metaDescription,
          isBasicAnalysis: isBasicAnalysis
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('❌ Website analysis error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Failed to analyze website',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
