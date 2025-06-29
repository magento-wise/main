
import { VideoData, CustomerData } from './types.ts';

export async function generateArticlePreview(
  videoData: VideoData,
  customer: CustomerData,
  supabase: any
): Promise<{ suggested_title: string; summary: string; strategic_value: string; strategic_fit: string }> {
  const strategySettings = customer.strategy_settings || {};
  const language = strategySettings.language || 'English';
  
  const prompt = `Based on the following video content and strategy settings, generate a strategic article preview in ${language}.

Video Title: ${videoData.title}
Channel: ${videoData.channel_name}
Transcript: ${videoData.transcript.substring(0, 2000)}...

Strategy Settings: ${JSON.stringify(strategySettings, null, 2)}

Generate a response in this EXACT format (use [title] markers only, no HTML or markdown) in ${language}:

[title]Suggested Article Title[/title]
[A compelling, SEO-optimized title that aligns with the strategy in ${language}]

[title]Summary[/title]
[3-5 sentence overview of the article's value and main content points in ${language}]

[title]Why This Article is Valuable for the Client[/title]
[Personalized justification based on client goals, strategy settings, and how this content fits their business objectives in ${language}]

Keep the response under 500 tokens total and write everything in ${language}.`;

  try {
    const { data, error } = await supabase.functions.invoke('generate-articles', {
      body: {
        prompt,
        maxTokens: 500,
        temperature: 0.7,
        isPreview: true,
        language: language
      }
    });

    if (error) throw error;
    
    const response = data.content || '';
    return parsePreviewResponse(response, strategySettings);
  } catch (error) {
    console.error('Preview generation error:', error);
    throw error;
  }
}

function parsePreviewResponse(response: string, strategySettings: any): {
  suggested_title: string;
  summary: string;
  strategic_value: string;
  strategic_fit: string;
} {
  const titleMatch = response.match(/\[title\]Suggested Article Title\[\/title\]\s*([^[]+)/);
  const summaryMatch = response.match(/\[title\]Summary\[\/title\]\s*([^[]+)/);
  const valueMatch = response.match(/\[title\]Why This Article is Valuable for the Client\[\/title\]\s*([^[]+)/);

  const strategicFit = determineStrategicFit(strategySettings, response);

  return {
    suggested_title: titleMatch ? titleMatch[1].trim() : 'Generated Article Title',
    summary: summaryMatch ? summaryMatch[1].trim() : 'Article summary not available',
    strategic_value: valueMatch ? valueMatch[1].trim() : 'Strategic value assessment not available',
    strategic_fit: strategicFit
  };
}

function determineStrategicFit(strategySettings: any, content: string): string {
  const fits = [];
  
  if (strategySettings?.contentGoal === 'leadGeneration') {
    fits.push('Lead Generation');
  }
  if (strategySettings?.contentGoal === 'seoOptimization') {
    fits.push('SEO');
  }
  if (strategySettings?.contentGoal === 'brandBuilding') {
    fits.push('Brand Building');
  }
  if (content.toLowerCase().includes('tutorial') || content.toLowerCase().includes('how to')) {
    fits.push('Educational');
  }
  if (content.toLowerCase().includes('save time') || content.toLowerCase().includes('efficient')) {
    fits.push('Time-saving');
  }

  return fits.length > 0 ? fits.join(' + ') : 'General Content';
}

export async function generateFullArticle(
  videoData: VideoData,
  customer: CustomerData,
  supabase: any,
  previewData?: any
): Promise<{ title: string; content: string; excerpt: string }> {
  const strategySettings = customer.strategy_settings || {};
  const language = strategySettings.language || 'English';
  
  let basePrompt = `Create a comprehensive blog article in ${language} based on this YouTube video content:

Video Title: ${videoData.title}
Channel: ${videoData.channel_name}
Video Content: ${videoData.transcript}

Customer Context:
- Company: ${customer.company || 'the company'}
- Website: ${customer.wordpress_url || 'N/A'}
- Strategy Settings: ${JSON.stringify(strategySettings)}

IMPORTANT: Write the entire article in ${language}.`;

  // Add preview feedback if available
  if (previewData?.client_feedback) {
    basePrompt += `\n\nClient Feedback for this article: ${previewData.client_feedback}`;
  }

  basePrompt += `\n\nGenerate a well-structured article that:
1. Is written entirely in ${language}
2. Follows the customer's content strategy and goals
3. Is optimized for their target audience
4. Includes relevant keywords naturally
5. Has a compelling introduction and conclusion
6. Provides actionable value to readers

Format the response as:
TITLE: [Article title in ${language}]
EXCERPT: [Brief excerpt in ${language}]
CONTENT: [Full article content in ${language}]`;

  try {
    const { data, error } = await supabase.functions.invoke('generate-articles', {
      body: {
        prompt: basePrompt,
        maxTokens: 2000,
        temperature: 0.7,
        language: language
      }
    });

    if (error) throw error;

    const response = data.content || '';
    return parseArticleResponse(response);
  } catch (error) {
    console.error('Article generation error:', error);
    throw error;
  }
}

function parseArticleResponse(response: string): { title: string; content: string; excerpt: string } {
  const titleMatch = response.match(/TITLE:\s*(.+?)(?=EXCERPT:|$)/s);
  const excerptMatch = response.match(/EXCERPT:\s*(.+?)(?=CONTENT:|$)/s);
  const contentMatch = response.match(/CONTENT:\s*(.+)$/s);

  return {
    title: titleMatch ? titleMatch[1].trim() : 'Generated Article',
    content: contentMatch ? contentMatch[1].trim() : response,
    excerpt: excerptMatch ? excerptMatch[1].trim() : response.substring(0, 200) + '...'
  };
}
