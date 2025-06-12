import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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

// URL validation function
function isValidUrl(string: string): boolean {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

// Create basic analysis when website can't be scraped
async function createBasicAnalysisFromUrl(url: string) {
  const domain = new URL(url).hostname;
  const domainParts = domain.split('.');
  const companyName = domainParts[domainParts.length - 2] || domain;

  return {
    title: `${companyName.charAt(0).toUpperCase() + companyName.slice(1)} - Business Website`,
    metaDescription: `Professional business website for ${companyName}`,
    metaKeywords: `${companyName}, business, services, professional`,
    headings: {
      h1: [`Welcome to ${companyName}`, 'Our Services', 'About Us'],
      h2: ['Why Choose Us', 'Our Solutions', 'Contact Information'],
      h3: ['Experience', 'Quality', 'Results']
    },
    paragraphs: [
      `${companyName} is a professional business focused on delivering quality services to our clients.`,
      'We specialize in providing innovative solutions that meet the unique needs of each customer.',
      'Our team is dedicated to excellence and committed to helping businesses achieve their goals.'
    ],
    ctaButtons: ['Contact Us', 'Learn More', 'Get Started', 'Request Quote'],
    domain: domain,
    wordCount: 150,
    isBasicAnalysis: true
  };
}

// Website scraping function with better error handling
async function scrapeWebsiteContent(url: string) {
  const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.1 Safari/605.1.15',
    'Mozilla/5.0 (compatible; AuthorityRank/1.0; +https://authorityrank.app)'
  ];

  let lastError;

  // Try different user agents
  for (const userAgent of userAgents) {
    try {
      console.log(`Trying to fetch with user agent: ${userAgent.substring(0, 50)}...`);
      
      const response = await fetch(url, {
        headers: {
          'User-Agent': userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'DNT': '1',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1',
        },
        redirect: 'follow'
      });

      if (response.ok) {
        console.log(`✅ Successfully fetched with status: ${response.status}`);
        const html = await response.text();
        return parseHtmlContent(html, url);
      } else {
        lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
        console.log(`❌ Failed with status ${response.status}, trying next user agent...`);
      }
    } catch (error) {
      lastError = error;
      console.log(`❌ Request failed: ${error.message}, trying next user agent...`);
    }
  }

  // If all attempts failed, throw the last error
  throw lastError || new Error('All scraping attempts failed');
}

function parseHtmlContent(html: string, url: string) {
  // Basic HTML parsing without external libraries
  const title = extractBetween(html, '<title>', '</title>') || '';
  const metaDescription = extractMetaContent(html, 'description') || '';
  const metaKeywords = extractMetaContent(html, 'keywords') || '';
  
  // Extract headings
  const h1Tags = extractAllMatches(html, /<h1[^>]*>(.*?)<\/h1>/gi);
  const h2Tags = extractAllMatches(html, /<h2[^>]*>(.*?)<\/h2>/gi);
  const h3Tags = extractAllMatches(html, /<h3[^>]*>(.*?)<\/h3>/gi);
  
  // Extract paragraphs (simplified)
  const paragraphs = extractAllMatches(html, /<p[^>]*>(.*?)<\/p>/gi)
    .filter(text => text.length > 30)
    .slice(0, 15);
  
  // Extract button texts (simplified)
  const buttons = extractAllMatches(html, /<button[^>]*>(.*?)<\/button>/gi);
  const buttonLinks = extractAllMatches(html, /<a[^>]*class="[^"]*button[^"]*"[^>]*>(.*?)<\/a>/gi);
  const ctaButtons = [...buttons, ...buttonLinks]
    .filter(text => text.length > 0 && text.length < 100);

  return {
    title: cleanHtml(title),
    metaDescription: cleanHtml(metaDescription),
    metaKeywords: cleanHtml(metaKeywords),
    
    headings: {
      h1: h1Tags.map(cleanHtml),
      h2: h2Tags.map(cleanHtml),
      h3: h3Tags.map(cleanHtml)
    },

    paragraphs: paragraphs.map(cleanHtml),
    ctaButtons: ctaButtons.map(cleanHtml),
    
    domain: new URL(url).hostname,
    wordCount: html.replace(/<[^>]*>/g, '').split(/\s+/).length
  };
}

// Helper functions for HTML parsing
function extractBetween(html: string, start: string, end: string): string | null {
  const startIndex = html.toLowerCase().indexOf(start.toLowerCase());
  if (startIndex === -1) return null;
  
  const contentStart = startIndex + start.length;
  const endIndex = html.toLowerCase().indexOf(end.toLowerCase(), contentStart);
  if (endIndex === -1) return null;
  
  return html.substring(contentStart, endIndex).trim();
}

function extractMetaContent(html: string, name: string): string | null {
  const regex = new RegExp(`<meta[^>]*name="${name}"[^>]*content="([^"]*)"`, 'i');
  const match = html.match(regex);
  return match ? match[1] : null;
}

function extractAllMatches(html: string, regex: RegExp): string[] {
  const matches = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    matches.push(match[1]);
  }
  return matches;
}

function cleanHtml(text: string): string {
  return text.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, '').trim();
}

// AI strategy generation function with SEO keywords
async function generateContentStrategy(scrapedData: any, websiteUrl: string, customerInfo: any, isBasicAnalysis = false) {
  const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openaiApiKey) {
    throw new Error('OpenAI API key not configured');
  }

  const analysisNote = isBasicAnalysis ? 
    "\n\nNote: This analysis is based on URL and domain information as the website content could not be directly accessed." : 
    "";

  const analysisPrompt = `
You are an expert content strategist analyzing websites for AuthorityRank - a platform that creates authority-building content automatically.

Website Data:
- URL: ${websiteUrl}
- Title: ${scrapedData.title}
- Description: ${scrapedData.metaDescription}
- Domain: ${scrapedData.domain}
- Main headings: ${scrapedData.headings.h1.join(', ')}
- Secondary headings: ${scrapedData.headings.h2.join(', ')}
- CTA buttons: ${scrapedData.ctaButtons.slice(0, 5).join(', ')}
- Content sample: ${scrapedData.paragraphs.slice(0, 3).join(' ').substring(0, 800)}
- Meta keywords: ${scrapedData.metaKeywords}${analysisNote}

Customer Info:
- Name: ${customerInfo.full_name || 'Business Owner'}
- Existing strategy: ${customerInfo.strategy_settings ? 'Yes' : 'No'}

Generate a comprehensive content strategy including:

1. Content goals (3-4 goals)
2. Detailed target audience
3. Tone and style (3-4 characteristics)
4. Content topics (4-6 topics)
5. Call-to-actions (4-5 CTAs)
6. Brand analysis (colors, style, industry)
7. SEO KEYWORDS - Generate 12-15 relevant SEO keywords based on:
   - Website content analysis
   - Industry relevance
   - Search intent matching
   - Long-tail and short-tail mix
   - Competition consideration

Return JSON only, no additional text:
{
  "content_goals": [],
  "target_audience": "",
  "tone_style": [],
  "content_topics": [],
  "call_to_actions": [],
  "brand_colors": {"primary": "", "secondary": ""},
  "visual_style": "",
  "industry": "",
  "company_name": "",
  "key_services": [],
  "seo_keywords": [
    {
      "keyword": "primary keyword example",
      "type": "primary|secondary|long-tail",
      "search_intent": "informational|commercial|transactional|navigational",
      "priority": "high|medium|low",
      "estimated_difficulty": "easy|medium|hard"
    }
  ],
  "confidence_score": 0.85
}
`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are an expert content strategist and SEO specialist. Return only valid JSON, no additional text.'
          },
          {
            role: 'user',
            content: analysisPrompt
          }
        ],
        temperature: 0.7,
        max_tokens: 3000
      })
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(`OpenAI API error: ${data.error?.message || 'Unknown error'}`);
    }

    const strategyText = data.choices[0].message.content.trim();
    
    // Clean JSON from possible code blocks
    const cleanJson = strategyText.replace(/```json\n?|\n?```/g, '').trim();
    
    // Parse and validate JSON
    const strategy = JSON.parse(cleanJson);
    
    // Add metadata
    strategy.analysis_metadata = {
      analyzed_at: new Date().toISOString(),
      word_count: scrapedData.wordCount,
      is_basic_analysis: isBasicAnalysis,
      confidence_factors: {
        content_richness: scrapedData.paragraphs.length > 5 ? 'high' : 'medium',
        cta_presence: scrapedData.ctaButtons.length > 2 ? 'strong' : 'weak',
        analysis_type: isBasicAnalysis ? 'url_based' : 'content_based'
      }
    };

    return strategy;

  } catch (error) {
    console.error('AI strategy generation error:', error);
    
    // Fallback to basic strategy with SEO keywords
    return generateFallbackStrategy(scrapedData, customerInfo, isBasicAnalysis);
  }
}

// Save SEO keywords to database
async function saveSeoKeywords(supabaseClient: any, customerId: string, seoKeywords: any[]) {
  try {
    // Delete existing keywords for this customer
    await supabaseClient
      .from('seo_keywords')
      .delete()
      .eq('customer_id', customerId);

    // Insert new keywords
    const keywordsToInsert = seoKeywords.map((keyword, index) => ({
      customer_id: customerId,
      keyword_text: keyword.keyword,
      is_primary: keyword.type === 'primary' || keyword.priority === 'high',
      priority_order: index,
      search_intent: keyword.search_intent || 'informational',
      estimated_difficulty: keyword.estimated_difficulty || 'medium'
    }));

    const { error } = await supabaseClient
      .from('seo_keywords')
      .insert(keywordsToInsert);

    if (error) {
      console.error('Error saving SEO keywords:', error);
    } else {
      console.log('✅ SEO keywords saved successfully');
    }
  } catch (error) {
    console.error('Error in saveSeoKeywords:', error);
  }
}

// Enhanced fallback strategy with SEO keywords
function generateFallbackStrategy(scrapedData: any, customerInfo: any, isBasicAnalysis = false) {
  const domain = scrapedData.domain || 'your-business';
  const companyName = scrapedData.title?.split(' ')[0] || domain.split('.')[0] || 'Your Company';

  // Generate basic SEO keywords based on domain and available data
  const fallbackSeoKeywords = [
    { keyword: `${companyName.toLowerCase()} services`, type: 'primary', search_intent: 'commercial', priority: 'high', estimated_difficulty: 'medium' },
    { keyword: `${companyName.toLowerCase()} solutions`, type: 'secondary', search_intent: 'commercial', priority: 'medium', estimated_difficulty: 'medium' },
    { keyword: `professional ${companyName.toLowerCase()}`, type: 'long-tail', search_intent: 'informational', priority: 'medium', estimated_difficulty: 'easy' },
    { keyword: 'business consulting', type: 'secondary', search_intent: 'commercial', priority: 'medium', estimated_difficulty: 'hard' },
    { keyword: 'expert advice', type: 'long-tail', search_intent: 'informational', priority: 'low', estimated_difficulty: 'easy' },
    { keyword: `${companyName.toLowerCase()} company`, type: 'primary', search_intent: 'navigational', priority: 'high', estimated_difficulty: 'easy' },
    { keyword: 'business growth', type: 'secondary', search_intent: 'informational', priority: 'medium', estimated_difficulty: 'medium' },
    { keyword: 'professional services', type: 'secondary', search_intent: 'commercial', priority: 'medium', estimated_difficulty: 'hard' }
  ];

  return {
    content_goals: [
      "Build authority in your industry",
      "Generate qualified leads",
      "Increase brand awareness",
      "Establish thought leadership"
    ],
    target_audience: "Business owners and entrepreneurs, aged 30-50, looking for professional solutions",
    tone_style: ["Professional", "Helpful", "Authoritative", "Trustworthy"],
    content_topics: [
      "Business growth strategies",
      "Industry insights", 
      "Case studies and success stories",
      "Best practices and tips",
      "Market trends and analysis",
      "Customer success stories"
    ],
    call_to_actions: [
      "Schedule a consultation",
      "Download our guide",
      "Start your free trial",
      "Contact us today",
      "Learn more about our services"
    ],
    brand_colors: {
      primary: "#2563eb",
      secondary: "#f59e0b"
    },
    visual_style: "Clean and professional",
    industry: "Business services",
    company_name: companyName,
    key_services: ["Consulting", "Professional services", "Business solutions"],
    seo_keywords: fallbackSeoKeywords,
    confidence_score: isBasicAnalysis ? 0.4 : 0.6,
    is_fallback: true,
    analysis_metadata: {
      analyzed_at: new Date().toISOString(),
      word_count: scrapedData.wordCount || 0,
      is_basic_analysis: isBasicAnalysis,
      confidence_factors: {
        content_richness: 'limited',
        cta_presence: 'unknown',
        analysis_type: isBasicAnalysis ? 'url_based_fallback' : 'fallback'
      }
    }
  };
}
