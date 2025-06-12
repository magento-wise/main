
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const openAIApiKey = Deno.env.get('OPENAI_API_KEY');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url, analysisType = 'comprehensive' } = await req.json();

    if (!url) {
      throw new Error('Website URL is required');
    }

    if (!openAIApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    console.log(`Analyzing website: ${url}`);

    // Fetch website content
    let websiteContent = '';
    try {
      const websiteResponse = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; Website Analyzer Bot)'
        }
      });
      
      if (!websiteResponse.ok) {
        throw new Error(`Failed to fetch website: ${websiteResponse.status}`);
      }
      
      websiteContent = await websiteResponse.text();
      
      // Extract text content from HTML (basic cleanup)
      websiteContent = websiteContent
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .substring(0, 8000); // Limit content length
        
    } catch (error) {
      console.error('Error fetching website:', error);
      throw new Error(`Failed to fetch website content: ${error.message}`);
    }

    // Prepare analysis prompt based on type
    let systemPrompt = '';
    let userPrompt = '';

    switch (analysisType) {
      case 'content-strategy':
        systemPrompt = `You are an expert content strategist. Analyze the website content and provide insights for content marketing strategy.`;
        userPrompt = `Analyze this website content and provide:
1. Brand tone and voice characteristics
2. Target audience insights
3. Content themes and topics
4. Suggested content goals
5. Brand colors and visual style recommendations
6. Call-to-action suggestions

Website content: ${websiteContent}

Respond in JSON format with the following structure:
{
  "brandTone": ["tone1", "tone2"],
  "targetAudience": "description",
  "contentThemes": ["theme1", "theme2"],
  "contentGoals": ["goal1", "goal2"],
  "brandColors": {"primary": "#color1", "secondary": "#color2"},
  "visualStyle": "description",
  "callToActions": ["cta1", "cta2"]
}`;
        break;
        
      case 'seo':
        systemPrompt = `You are an SEO expert. Analyze the website for SEO optimization opportunities.`;
        userPrompt = `Analyze this website content for SEO and provide:
1. Main keywords and phrases
2. Content gaps
3. SEO recommendations
4. Meta description suggestions

Website content: ${websiteContent}

Respond in JSON format.`;
        break;
        
      default:
        systemPrompt = `You are a website analysis expert. Provide comprehensive insights about the website.`;
        userPrompt = `Analyze this website content and provide insights about:
1. Business type and industry
2. Main value propositions
3. Target audience
4. Content quality and structure
5. Brand personality
6. Competitive advantages

Website content: ${websiteContent}

Respond in JSON format with clear, actionable insights.`;
    }

    // Call OpenAI API
    const openAIResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!openAIResponse.ok) {
      const errorData = await openAIResponse.json();
      throw new Error(`OpenAI API error: ${errorData.error?.message || 'Unknown error'}`);
    }

    const openAIData = await openAIResponse.json();
    const analysisResult = openAIData.choices[0].message.content;

    // Try to parse as JSON, fallback to text if not valid JSON
    let parsedResult;
    try {
      parsedResult = JSON.parse(analysisResult);
    } catch (e) {
      parsedResult = { analysis: analysisResult };
    }

    console.log('Website analysis completed successfully');

    return new Response(
      JSON.stringify({
        success: true,
        url,
        analysisType,
        result: parsedResult,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Error in analyze-website function:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false,
        timestamp: new Date().toISOString()
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
