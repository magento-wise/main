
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

    // Step 1: Scrape website content
    console.log('🔍 Starting website analysis for:', websiteUrl);
    const scrapedData = await scrapeWebsiteContent(websiteUrl);

    // Step 2: Generate strategy with AI
    console.log('🤖 Generating strategy with AI...');
    const strategy = await generateContentStrategy(scrapedData, websiteUrl, customer);

    return new Response(
      JSON.stringify({
        success: true,
        strategy: strategy,
        websiteData: {
          url: websiteUrl,
          title: scrapedData.title,
          description: scrapedData.metaDescription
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

// Website scraping function
async function scrapeWebsiteContent(url: string) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AuthorityRank/1.0; +https://authorityrank.app)'
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const html = await response.text();
    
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

    const scrapedData = {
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

    return scrapedData;

  } catch (error) {
    console.error('Scraping error:', error);
    throw new Error(`Failed to scrape website: ${error.message}`);
  }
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

// AI strategy generation function
async function generateContentStrategy(scrapedData: any, websiteUrl: string, customerInfo: any) {
  const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openaiApiKey) {
    throw new Error('OpenAI API key not configured');
  }

  const analysisPrompt = `
You are an expert content strategist analyzing websites for AuthorityRank - a platform that creates authority-building content automatically.

Website Data:
- URL: ${websiteUrl}
- Title: ${scrapedData.title}
- Description: ${scrapedData.metaDescription}
- Domain: ${scrapedData.domain}
- Main headings: ${scrapedData.headings.h1.join(', ')}
- CTA buttons: ${scrapedData.ctaButtons.slice(0, 5).join(', ')}
- Content sample: ${scrapedData.paragraphs.slice(0, 2).join(' ').substring(0, 500)}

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
            content: 'You are an expert content strategist. Return only valid JSON, no additional text.'
          },
          {
            role: 'user',
            content: analysisPrompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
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
      confidence_factors: {
        content_richness: scrapedData.paragraphs.length > 5 ? 'high' : 'medium',
        cta_presence: scrapedData.ctaButtons.length > 2 ? 'strong' : 'weak'
      }
    };

    return strategy;

  } catch (error) {
    console.error('AI strategy generation error:', error);
    
    // Fallback to basic strategy
    return generateFallbackStrategy(scrapedData, customerInfo);
  }
}

// Basic fallback strategy
function generateFallbackStrategy(scrapedData: any, customerInfo: any) {
  return {
    content_goals: [
      "Build authority in your industry",
      "Generate qualified leads",
      "Increase brand awareness"
    ],
    target_audience: "Business owners and entrepreneurs, aged 30-50, looking for professional solutions",
    tone_style: ["Professional", "Helpful", "Authoritative"],
    content_topics: [
      "Business growth strategies",
      "Industry insights", 
      "Case studies",
      "Best practices"
    ],
    call_to_actions: [
      "Schedule a consultation",
      "Download our guide",
      "Start your free trial",
      "Contact us today"
    ],
    brand_colors: {
      primary: "#2563eb",
      secondary: "#f59e0b"
    },
    visual_style: "Clean and professional",
    industry: "Business services",
    company_name: scrapedData.title.split(' ')[0] || "The Company",
    key_services: ["Consulting", "Professional services"],
    confidence_score: 0.6,
    is_fallback: true
  };
}
