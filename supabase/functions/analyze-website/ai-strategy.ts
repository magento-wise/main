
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
  
  // Get AI integrations from customer's brand settings
  const aiIntegrations = customer.brand_settings?.ai_integrations || [];
  const openaiIntegration = aiIntegrations.find((integration: any) => integration.type === 'openai');
  const anthropicIntegration = aiIntegrations.find((integration: any) => integration.type === 'anthropic');
  const geminiIntegration = aiIntegrations.find((integration: any) => integration.type === 'gemini');
  const deepseekIntegration = aiIntegrations.find((integration: any) => integration.type === 'deepseek');
  const xaiIntegration = aiIntegrations.find((integration: any) => integration.type === 'xai');
  
  // Fallback to environment variable for OpenAI
  const openaiApiKey = openaiIntegration?.apiKey || Deno.env.get('OPENAI_API_KEY');
  const anthropicApiKey = anthropicIntegration?.apiKey;
  const geminiApiKey = geminiIntegration?.apiKey;
  const deepseekApiKey = deepseekIntegration?.apiKey;
  const xaiApiKey = xaiIntegration?.apiKey;
  
  if (!openaiApiKey && !anthropicApiKey && !geminiApiKey && !deepseekApiKey && !xaiApiKey) {
    throw new Error('No AI API key configured. Please set up an AI integration (OpenAI, Anthropic, Gemini, DeepSeek, or xAI).');
  }

  // Enhanced prompt with better brand color analysis instructions
  const brandColorInfo = websiteData.cssColors && websiteData.cssColors.length > 0 
    ? `\n🎨 EXTRACTED BRAND COLORS FROM WEBSITE: ${websiteData.cssColors.slice(0, 8).join(', ')}`
    : '';
  
  const logoInfo = websiteData.logoUrls && websiteData.logoUrls.length > 0
    ? `\n🖼️ LOGO URLs FOUND: ${websiteData.logoUrls.slice(0, 2).join(', ')}`
    : '';

  const brandElementsInfo = websiteData.brandElements && websiteData.brandElements.length > 0
    ? `\n🔧 BRAND ELEMENTS: ${websiteData.brandElements.slice(0, 5).join(', ')}`
    : '';

  const prompt = `Analyze this website and create a comprehensive content strategy:

Website: ${websiteUrl}
Title: ${websiteData.title || 'Not available'}
Meta Description: ${websiteData.metaDescription || 'Not available'}
Content: ${websiteData.paragraphs?.slice(0, 5).join(' ') || 'Not available'}
Keywords: ${websiteData.metaKeywords || 'Not available'}${brandColorInfo}${logoInfo}${brandElementsInfo}

🚨 CRITICAL BRAND COLOR INSTRUCTIONS:
${websiteData.cssColors && websiteData.cssColors.length > 0 
  ? `- YOU MUST USE THE ACTUAL EXTRACTED COLORS: ${websiteData.cssColors.slice(0, 5).join(', ')}
- These are REAL colors from the website's CSS/styling including navigation bars and headers
- DO NOT generate random colors - use these exact colors
- Primary color should be the most prominent from: ${websiteData.cssColors.slice(0, 3).join(', ')}
- Secondary color should be a complementary color from the list
- If the logo is white/monochrome, prioritize navigation bar colors and header background colors
- If there's a clear brand color (like blue in navigation/headers), prioritize that`
  : `- No colors were extracted from the website
- Generate appropriate professional colors based on the industry/business type
- Use colors that would be suitable for the brand described`}

Based on this analysis, create a detailed content strategy with:
1. Content goals (3-4 specific goals)
2. Target audience description
3. Tone and style preferences (2-3 styles)
4. Content topics (4-6 topics)
5. Call-to-action suggestions (3-4 CTAs)
6. Brand colors (primary, secondary, optional accent) - MUST USE EXTRACTED COLORS IF AVAILABLE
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
    let aiProvider = 'AI';
    
    // Try providers in order: Anthropic, xAI, DeepSeek, Gemini, then OpenAI
    if (anthropicApiKey) {
      console.log('🧠 Using Anthropic Claude for analysis...');
      aiProvider = 'Claude';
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
      
    } else if (xaiIntegration?.apiKey) {
      console.log('⭐ Using xAI Grok for analysis...');
      aiProvider = 'Grok';
      response = await fetch('https://api.x.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${xaiIntegration.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'grok-beta',
          messages: [
            {
              role: 'system',
              content: 'You are an expert content strategist. Always respond with valid JSON only, no additional text. ALWAYS prioritize actual website colors when available - never ignore them. When logos are white, focus on navigation bar and header colors for brand detection.'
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
        throw new Error(`xAI API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      // Clean and parse the JSON response
      const cleanedContent = content.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleanedContent);
      
    } else if (deepseekIntegration?.apiKey) {
      console.log('🚀 Using DeepSeek for analysis...');
      aiProvider = 'DeepSeek';
      response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${deepseekIntegration.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            {
              role: 'system',
              content: 'You are an expert content strategist. Always respond with valid JSON only, no additional text. ALWAYS prioritize actual website colors when available - never ignore them. When logos are white, focus on navigation bar and header colors for brand detection.'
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
        throw new Error(`DeepSeek API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      // Clean and parse the JSON response
      const cleanedContent = content.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleanedContent);
      
    } else if (geminiIntegration?.apiKey) {
      console.log('✨ Using Google Gemini for analysis...');
      aiProvider = 'Gemini';
      response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${geminiIntegration.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are an expert content strategist. Always respond with valid JSON only, no additional text. ALWAYS prioritize actual website colors when available - never ignore them. When logos are white, focus on navigation bar and header colors for brand detection.\n\n${prompt}`
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2000,
          }
        }),
      });

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.candidates[0].content.parts[0].text;
      
      // Clean and parse the JSON response
      const cleanedContent = content.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleanedContent);
      
    } else if (openaiApiKey) {
      console.log('🤖 Using OpenAI GPT for analysis...');
      aiProvider = 'ChatGPT';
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
              role: 'system',              content: 'You are an expert content strategist. Always respond with valid JSON only, no additional text. ALWAYS prioritize actual website colors when available - never ignore them. When logos are white, focus on navigation bar and header colors for brand detection.'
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
