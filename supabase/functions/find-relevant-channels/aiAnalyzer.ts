
import { CategoryType, WebsiteInfo } from './types.ts';

export async function analyzeWebsiteCategory(
  websiteInfo: WebsiteInfo, 
  openaiApiKey: string | undefined
): Promise<CategoryType | null> {
  if (!openaiApiKey) {
    console.log('⚠️ No OpenAI API key available, skipping AI analysis');
    return null;
  }

  try {
    console.log('🤖 Attempting AI analysis...');
    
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
        model: 'gpt-4o-mini',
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
