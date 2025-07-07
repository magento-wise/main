
import { CategoryType, WebsiteInfo } from './types.ts';
import { fetchYouTubeChannelSuggestionPrompt, getDefaultChannelSuggestionPrompt } from './promptFetcher.ts';

export async function analyzeWebsiteWithCustomPrompt(
  websiteInfo: WebsiteInfo, 
  openaiApiKey: string | undefined
): Promise<any[] | null> {
  if (!openaiApiKey) {
    console.log('⚠️ No OpenAI API key available, skipping AI analysis');
    return null;
  }

  try {
    console.log('🤖 Using YouTube Channel Suggestion Prompt for analysis...');
    
    // Fetch the custom prompt from database
    let promptConfig = await fetchYouTubeChannelSuggestionPrompt();
    
    // Use default prompt if none found in database
    if (!promptConfig) {
      console.log('📝 Using default YouTube channel suggestion prompt');
      promptConfig = {
        content: getDefaultChannelSuggestionPrompt(),
        model: 'gpt-4.1-2025-04-14'
      };
    }
    
    console.log('🤖 Using AI model:', promptConfig.model);
    
    // Replace placeholders in prompt
    const processedPrompt = promptConfig.content
      .replace('{websiteUrl}', websiteInfo.url)
      .replace('{websiteTitle}', websiteInfo.title)
      .replace('{websiteDescription}', websiteInfo.description);

    // Determine if we're using OpenAI or Anthropic
    const isClaudeModel = promptConfig.model.startsWith('claude');
    
    if (isClaudeModel) {
      // Use Anthropic API
      const anthropicApiKey = Deno.env.get('ANTHROPIC_API_KEY');
      if (!anthropicApiKey) {
        console.log('⚠️ No Anthropic API key available, falling back to OpenAI');
        return await callOpenAI(processedPrompt, 'gpt-4.1-2025-04-14', openaiApiKey);
      }
      
      return await callAnthropic(processedPrompt, promptConfig.model, anthropicApiKey);
    } else {
      // Use OpenAI API
      return await callOpenAI(processedPrompt, promptConfig.model, openaiApiKey);
    }
  } catch (error) {
    console.log('❌ AI analysis with custom prompt failed:', error);
  }

  return null;
}

async function callOpenAI(prompt: string, model: string, apiKey: string): Promise<any[] | null> {
  try {
    const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model,
        messages: [
          {
            role: 'system',
            content: 'You are a YouTube channel discovery expert. Provide detailed channel suggestions based on the website analysis.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.2,
        max_tokens: 4000
      })
    });

    if (chatResponse.ok) {
      const chatData = await chatResponse.json();
      const suggestions = chatData.choices[0]?.message?.content;
      
      console.log('✅ AI channel suggestions generated using OpenAI');
      
      // Try to parse structured response, fallback to text analysis
      try {
        const parsed = JSON.parse(suggestions);
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        // If not JSON, return as text analysis
        return [{ analysis: suggestions }];
      }
    }
  } catch (error) {
    console.log('❌ OpenAI API call failed:', error);
  }
  
  return null;
}

async function callAnthropic(prompt: string, model: string, apiKey: string): Promise<any[] | null> {
  try {
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 4000,
        temperature: 0.2,
        system: 'You are a YouTube channel discovery expert. Provide detailed channel suggestions based on the website analysis.',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    if (anthropicResponse.ok) {
      const anthropicData = await anthropicResponse.json();
      const suggestions = anthropicData.content[0]?.text;
      
      console.log('✅ AI channel suggestions generated using Anthropic');
      
      // Try to parse structured response, fallback to text analysis
      try {
        const parsed = JSON.parse(suggestions);
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        // If not JSON, return as text analysis
        return [{ analysis: suggestions }];
      }
    }
  } catch (error) {
    console.log('❌ Anthropic API call failed:', error);
  }
  
  return null;
}

// Keep the old function for fallback category determination
export async function analyzeWebsiteCategory(
  websiteInfo: WebsiteInfo, 
  openaiApiKey: string | undefined
): Promise<CategoryType | null> {
  if (!openaiApiKey) {
    console.log('⚠️ No OpenAI API key available, skipping AI analysis');
    return null;
  }

  try {
    console.log('🤖 Attempting fallback category analysis...');
    
    const websiteData = `
Website: ${websiteInfo.url}
Title: ${websiteInfo.title}
Description: ${websiteInfo.description}
    `.trim();

    const prompt = `
Analyze this website and determine the most relevant industry category:

${websiteData}

Based on the website content, respond with ONLY ONE of these categories:
- "realestate" (for real estate, property, homes, realty, mortgage, listings)
- "technology" (for tech, software, apps, AI, SaaS, development, startups)
- "food" (for restaurants, cafes, catering, food services, recipes, chefs)
- "fitness" (for gyms, health, wellness, nutrition, personal training)
- "running" (for running shoes, athletic gear, sports brands, marathon training)
- "business" (for general business, marketing, consulting, services)

Look for keywords that clearly indicate the industry. Respond with just the category name, nothing else.
    `;

    const chatResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4.1-2025-04-14',
        messages: [
          {
            role: 'system',
            content: 'You are a website categorization expert. Respond only with the category name.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.1,
        max_tokens: 50
      })
    });

    if (chatResponse.ok) {
      const chatData = await chatResponse.json();
      const category = chatData.choices[0]?.message?.content?.trim().toLowerCase() as CategoryType;
      
      console.log('🎯 AI determined category:', category);
      
      if (['realestate', 'technology', 'food', 'fitness', 'running', 'business'].includes(category)) {
        return category;
      }
    }
  } catch (aiError) {
    console.log('❌ AI analysis failed:', aiError);
  }

  return null;
}
