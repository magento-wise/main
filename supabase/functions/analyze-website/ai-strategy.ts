
import { ScrapedData, CustomerInfo, GeneratedStrategy } from './types.ts';

export async function generateContentStrategy(
  scrapedData: ScrapedData, 
  websiteUrl: string, 
  customer: CustomerInfo, 
  isBasicAnalysis: boolean = false
): Promise<GeneratedStrategy> {
  
  const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openaiApiKey) {
    throw new Error('OpenAI API key not configured');
  }

  // Enhanced prompt to generate comprehensive strategy with SEO keywords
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
- Meta keywords: ${scrapedData.metaKeywords}
- Analysis type: ${isBasicAnalysis ? 'Basic (URL-based)' : 'Full content analysis'}

Customer Info:
- Name: ${customer.full_name || 'Business owner'}
- Strategy settings: ${JSON.stringify(customer.strategy_settings || {})}

Generate a comprehensive content strategy including SEO keywords based on the website analysis.

IMPORTANT: Generate 8-15 relevant SEO keywords that include:
- Primary keywords (2-3): Main business focus, high commercial intent
- Secondary keywords (4-6): Supporting topics, medium difficulty  
- Long-tail keywords (4-6): Specific phrases, easier to rank

Return ONLY valid JSON, no additional text:
{
  "content_goals": ["Build industry authority", "Generate qualified leads", "Establish thought leadership"],
  "target_audience": "Detailed description of ideal customer",
  "tone_style": ["Professional", "Trustworthy", "Expert"],
  "content_topics": ["Industry insights", "Best practices", "Case studies", "How-to guides"],
  "call_to_actions": ["Contact us", "Get quote", "Learn more", "Schedule consultation"],
  "brand_colors": {"primary": "#2563eb", "secondary": "#f59e0b"},
  "visual_style": "Professional and modern",
  "industry": "Identified industry",
  "company_name": "Extracted or inferred company name",
  "key_services": ["Service 1", "Service 2", "Service 3"],
  "seo_keywords": [
    {
      "keyword": "primary business keyword",
      "type": "primary",
      "search_intent": "commercial",
      "priority": "high",
      "estimated_difficulty": "medium"
    },
    {
      "keyword": "secondary related keyword",
      "type": "secondary", 
      "search_intent": "informational",
      "priority": "medium",
      "estimated_difficulty": "easy"
    },
    {
      "keyword": "long tail specific phrase",
      "type": "long-tail",
      "search_intent": "transactional", 
      "priority": "medium",
      "estimated_difficulty": "easy"
    }
  ],
  "confidence_score": 0.85,
  "analysis_metadata": {
    "analyzed_at": "${new Date().toISOString()}",
    "word_count": ${scrapedData.wordCount},
    "is_basic_analysis": ${isBasicAnalysis},
    "confidence_factors": {
      "content_richness": "${isBasicAnalysis ? 'limited' : 'comprehensive'}",
      "cta_presence": "${scrapedData.ctaButtons.length > 0 ? 'good' : 'limited'}",
      "analysis_type": "${isBasicAnalysis ? 'url_based' : 'content_based'}"
    }
  }
}`;

  try {
    console.log('🤖 Calling OpenAI API for strategy generation...');
    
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
            content: 'You are an expert content strategist who generates comprehensive marketing strategies in JSON format. Always return valid JSON only.'
          },
          {
            role: 'user', 
            content: analysisPrompt
          }
        ],
        max_tokens: 2000,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const aiResponse = data.choices[0]?.message?.content;

    if (!aiResponse) {
      throw new Error('No response from OpenAI API');
    }

    console.log('✅ Received AI response:', aiResponse.substring(0, 200) + '...');

    // Parse the AI response
    let strategy: GeneratedStrategy;
    try {
      strategy = JSON.parse(aiResponse);
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      console.log('Raw AI response:', aiResponse);
      
      // Fallback strategy with basic SEO keywords
      strategy = createFallbackStrategy(scrapedData, websiteUrl);
    }

    // Ensure SEO keywords are properly formatted
    if (strategy.seo_keywords && Array.isArray(strategy.seo_keywords)) {
      strategy.seo_keywords = strategy.seo_keywords.map(keyword => ({
        keyword: keyword.keyword || 'business services',
        type: keyword.type || 'secondary',
        search_intent: keyword.search_intent || 'informational',
        priority: keyword.priority || 'medium',
        estimated_difficulty: keyword.estimated_difficulty || 'medium'
      }));
    } else {
      // Generate basic SEO keywords if none provided
      strategy.seo_keywords = generateBasicSeoKeywords(scrapedData, websiteUrl);
    }

    console.log(`✅ Generated ${strategy.seo_keywords?.length || 0} SEO keywords`);
    
    return strategy;

  } catch (error) {
    console.error('❌ AI strategy generation failed:', error);
    
    // Return fallback strategy with SEO keywords
    const fallbackStrategy = createFallbackStrategy(scrapedData, websiteUrl);
    fallbackStrategy.is_fallback = true;
    
    return fallbackStrategy;
  }
}

function createFallbackStrategy(scrapedData: ScrapedData, websiteUrl: string): GeneratedStrategy {
  const domain = scrapedData.domain;
  const companyName = domain.split('.')[0] || 'Business';
  
  return {
    content_goals: [
      "Build brand authority and trust",
      "Generate qualified leads",
      "Educate target audience",
      "Establish industry expertise"
    ],
    target_audience: `Professional clients and businesses seeking ${companyName.toLowerCase()} services and solutions`,
    tone_style: ["Professional", "Trustworthy", "Informative", "Solution-focused"],
    content_topics: [
      "Industry insights and trends",
      "Best practices and guides", 
      "Case studies and success stories",
      "Product updates and announcements"
    ],
    call_to_actions: [
      "Contact us today",
      "Get your free consultation",
      "Learn more about our services",
      "Request a quote",
      "Schedule a demo"
    ],
    brand_colors: {
      primary: "#2563eb",
      secondary: "#f59e0b"
    },
    visual_style: "Professional and modern",
    industry: "Professional services",
    company_name: companyName,
    key_services: [
      `${companyName} consulting`,
      "Professional solutions",
      "Expert services"
    ],
    seo_keywords: generateBasicSeoKeywords(scrapedData, websiteUrl),
    confidence_score: 0.6,
    analysis_metadata: {
      analyzed_at: new Date().toISOString(),
      word_count: scrapedData.wordCount || 0,
      is_basic_analysis: true,
      confidence_factors: {
        content_richness: "limited",
        cta_presence: scrapedData.ctaButtons.length > 0 ? "good" : "limited",
        analysis_type: "fallback"
      }
    }
  };
}

function generateBasicSeoKeywords(scrapedData: ScrapedData, websiteUrl: string) {
  const domain = scrapedData.domain;
  const companyName = domain.split('.')[0] || 'business';
  
  return [
    {
      keyword: `${companyName} services`,
      type: 'primary' as const,
      search_intent: 'commercial' as const,
      priority: 'high' as const,
      estimated_difficulty: 'medium' as const
    },
    {
      keyword: `professional ${companyName}`,
      type: 'primary' as const,
      search_intent: 'commercial' as const,
      priority: 'high' as const,
      estimated_difficulty: 'medium' as const
    },
    {
      keyword: `${companyName} solutions`,
      type: 'secondary' as const,
      search_intent: 'informational' as const,
      priority: 'medium' as const,
      estimated_difficulty: 'easy' as const
    },
    {
      keyword: `how to choose ${companyName}`,
      type: 'long-tail' as const,
      search_intent: 'informational' as const,
      priority: 'medium' as const,
      estimated_difficulty: 'easy' as const
    },
    {
      keyword: `best ${companyName} company`,
      type: 'long-tail' as const,
      search_intent: 'commercial' as const,
      priority: 'medium' as const,
      estimated_difficulty: 'medium' as const
    },
    {
      keyword: `${companyName} consultation`,
      type: 'secondary' as const,
      search_intent: 'transactional' as const,
      priority: 'medium' as const,
      estimated_difficulty: 'easy' as const
    }
  ];
}
