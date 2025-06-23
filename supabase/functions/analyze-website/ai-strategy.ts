import { Configuration, OpenAIApi } from "https://esm.sh/openai@3.2.1"

interface WebsiteData {
  domain: string
  title: string
  metaDescription: string
  headings: string[]
  paragraphs: string[]
  ctaButtons: string[]
  metaKeywords: string[]
  wordCount: number
}

export async function generateContentStrategy(websiteData: any, websiteUrl: string, customer: any): Promise<any> {
  // Determine which AI provider to use based on customer settings
  const aiIntegrations = customer.brand_settings?.ai_integrations || [];
  let apiKey = Deno.env.get('OPENAI_API_KEY')!;
  let aiProvider = 'openai';

  // Prioritize OpenAI if available
  const openaiIntegration = aiIntegrations.find((integration: any) => integration.type === 'openai');
  if (openaiIntegration && openaiIntegration.api_key) {
    apiKey = openaiIntegration.api_key;
    aiProvider = 'openai';
  } else if (Deno.env.get('OPENAI_API_KEY')) {
    apiKey = Deno.env.get('OPENAI_API_KEY')!;
    aiProvider = 'openai';
  }

  // Fallback to Anthropic if OpenAI is not available
  if (!apiKey) {
    const anthropicIntegration = aiIntegrations.find((integration: any) => integration.type === 'anthropic');
    if (anthropicIntegration && anthropicIntegration.api_key) {
      apiKey = anthropicIntegration.api_key;
      aiProvider = 'anthropic';
    }
  }

  if (!apiKey) {
    throw new Error('No AI API key');
  }

  const configuration = new Configuration({
    apiKey: apiKey,
  });

  const openai = new OpenAIApi(configuration);

  const prompt = `
Analyze this website and generate a comprehensive content strategy with industry analysis and content restrictions.

Website: ${websiteUrl}
Title: ${websiteData.title || 'Unknown'}
Meta Description: ${websiteData.metaDescription || 'No description'}
Content: ${websiteData.paragraphs?.slice(0, 5).join('\n') || 'No content found'}
Headings: ${websiteData.headings?.join(', ') || 'No headings'}
CTA Buttons: ${websiteData.ctaButtons?.join(', ') || 'No CTAs'}

Please provide a JSON response with the following structure:
{
  "content_goals": ["goal1", "goal2", "goal3"],
  "target_audience": "detailed audience description",
  "tone_style": ["tone1", "tone2"],
  "content_topics": ["topic1", "topic2", "topic3"],
  "call_to_actions": ["cta1", "cta2"],
  "brand_colors": {
    "primary": "#hexcolor",
    "secondary": "#hexcolor",
    "accent": "#hexcolor"
  },
  "visual_style": "style description",
  "seo_keywords": ["keyword1", "keyword2", "keyword3"],
  "industry": "specific industry category",
  "industry_details": {
    "primary_sector": "main business sector",
    "sub_categories": ["sub1", "sub2"],
    "business_type": "B2B/B2C/B2B2C",
    "market_focus": "local/national/global"
  },
  "content_restrictions": {
    "compliance_requirements": ["requirement1", "requirement2"],
    "prohibited_topics": ["topic1", "topic2"],
    "tone_guidelines": ["guideline1", "guideline2"],
    "legal_considerations": ["consideration1", "consideration2"],
    "platform_restrictions": ["restriction1", "restriction2"]
  }
}

For industry analysis:
- Identify the specific industry based on website content, services, and target audience
- Determine business type (B2B, B2C, or B2B2C)
- Assess market focus (local, national, or global)
- Identify relevant sub-categories within the industry

For content restrictions:
- Identify any regulatory compliance requirements (GDPR, HIPAA, financial regulations, etc.)
- Note any prohibited topics based on industry standards
- Suggest appropriate tone guidelines for the industry
- Highlight legal considerations specific to the business type
- Consider platform-specific restrictions for content distribution

Make sure all fields are filled with relevant, specific information based on the website analysis.
`;

  try {
    console.log('🤖 Calling OpenAI to generate content strategy...')
    const completion = await openai.createChatCompletion({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });

    const aiResponse = completion.data.choices[0].message?.content;
    console.log('✅ OpenAI response received')

    // Parse and validate the AI response
    let strategy;
    try {
      const cleanedResponse = aiResponse.replace(/```json\n?|\n?```/g, '').trim();
      strategy = JSON.parse(cleanedResponse);
      
      // Ensure industry and restrictions are properly structured
      if (!strategy.industry) {
        strategy.industry = 'General Business';
      }
      
      if (!strategy.industry_details) {
        strategy.industry_details = {
          primary_sector: strategy.industry,
          sub_categories: [],
          business_type: 'B2B',
          market_focus: 'national'
        };
      }
      
      if (!strategy.content_restrictions) {
        strategy.content_restrictions = {
          compliance_requirements: [],
          prohibited_topics: [],
          tone_guidelines: ['Professional', 'Respectful'],
          legal_considerations: [],
          platform_restrictions: []
        };
      }
      
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      throw new Error('Invalid AI response format');
    }

    return strategy;

  } catch (error: any) {
    console.error('❌ OpenAI completion error:', error)
    throw new Error(error.message || 'Failed to generate content strategy')
  }
}
