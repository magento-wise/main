
import { ScrapedData, CustomerInfo, GeneratedStrategy, SeoKeyword } from './types.ts';

// AI strategy generation function with SEO keywords
export async function generateContentStrategy(
  scrapedData: ScrapedData, 
  websiteUrl: string, 
  customerInfo: CustomerInfo, 
  isBasicAnalysis = false
): Promise<GeneratedStrategy> {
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

// Enhanced fallback strategy with SEO keywords
export function generateFallbackStrategy(scrapedData: ScrapedData, customerInfo: CustomerInfo, isBasicAnalysis = false): GeneratedStrategy {
  const domain = scrapedData.domain || 'your-business';
  const companyName = scrapedData.title?.split(' ')[0] || domain.split('.')[0] || 'Your Company';

  // Generate basic SEO keywords based on domain and available data
  const fallbackSeoKeywords: SeoKeyword[] = [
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
