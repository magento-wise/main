import { WebsiteData } from './scraper.ts'

interface Strategy {
  content_goals: string[]
  target_audience: string
  tone_style: string[]
  content_topics: string[]
  call_to_actions: string[]
  brand_colors: {
    primary: string
    secondary: string
    accent?: string
  }
  visual_style: string
  seo_keywords: string[]
  analysis_metadata?: {
    is_basic_analysis?: boolean
  }
}

export const generateContentStrategy = async (websiteData: any, websiteUrl: string, customer: any) => {
  console.log('🤖 Starting AI strategy generation...');
  
  // Get AI integration from customer's brand settings
  const aiIntegrations = customer.brand_settings?.ai_integrations || [];
  const openaiIntegration = aiIntegrations.find((integration: any) => integration.type === 'openai');
  const anthropicIntegration = aiIntegrations.find((integration: any) => integration.type === 'anthropic');
  
  // Fallback to environment variable for OpenAI
  const openaiApiKey = openaiIntegration?.apiKey || Deno.env.get('OPENAI_API_KEY');
  const anthropicApiKey = anthropicIntegration?.apiKey;
  
  if (!openaiApiKey && !anthropicApiKey) {
    throw new Error('No AI API key configured. Please set up OpenAI or Anthropic integration.');
  }

  const prompt = `Analyze this website and create a comprehensive content strategy:

Website: ${websiteUrl}
Title: ${websiteData.title || 'Not available'}
Meta Description: ${websiteData.metaDescription || 'Not available'}
Content: ${websiteData.paragraphs?.slice(0, 5).join(' ') || 'Not available'}
Keywords: ${websiteData.metaKeywords || 'Not available'}

Based on this analysis, create a detailed content strategy with:
1. Content goals (3-4 specific goals)
2. Target audience description
3. Tone and style preferences (2-3 styles)
4. Content topics (4-6 topics)
5. Call-to-action suggestions (3-4 CTAs)
6. Brand colors (primary, secondary, optional accent)
7. Visual style preference
8. SEO keywords (8-12 relevant keywords)

Return as valid JSON with this structure:
{
  "content_goals": ["goal1", "goal2", "goal3"],
  "target_audience": "detailed audience description",
  "tone_style": ["style1", "style2"],
  "content_topics": ["topic1", "topic2", "topic3", "topic4"],
  "call_to_actions": ["cta1", "cta2", "cta3"],
  "brand_colors": {
    "primary": "#hexcolor",
    "secondary": "#hexcolor",
    "accent": "#hexcolor"
  },
  "visual_style": "style name",
  "seo_keywords": ["keyword1", "keyword2", ...]
}`;

  try {
    let response;
    
    // Try Anthropic first if available, then OpenAI
    if (anthropicApiKey) {
      console.log('🧠 Using Anthropic Claude for analysis...');
      response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': anthropicApiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-sonnet-20240229',
          max_tokens: 2000,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ]
        })
      });

      if (!response.ok) {
        throw new Error(`Anthropic API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.content[0].text;
      
      // Extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Failed to extract JSON from Anthropic response');
      }
      
      return JSON.parse(jsonMatch[0]);
      
    } else if (openaiApiKey) {
      console.log('🤖 Using OpenAI GPT for analysis...');
      response = await fetch('https://api.openai.com/v1/chat/completions', {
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
              content: 'You are an expert content strategist. Always respond with valid JSON only, no additional text.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 2000
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      // Clean and parse the JSON response
      const cleanedContent = content.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleanedContent);
    }
    
  } catch (error) {
    console.error('❌ AI strategy generation failed:', error);
    throw new Error(`AI analysis failed: ${error.message}`);
  }
};
