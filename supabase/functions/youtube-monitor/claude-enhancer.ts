
import { CustomerData } from './types.ts';

// Normalize language names to proper case for consistent handling
function normalizeLanguage(language: string): string {
  const normalizedLang = language.toLowerCase().trim();
  
  const languageMap: { [key: string]: string } = {
    'english': 'English',
    'hebrew': 'Hebrew',
    'spanish': 'Spanish', 
    'french': 'French',
    'german': 'German',
    'italian': 'Italian',
    'portuguese': 'Portuguese',
    'russian': 'Russian',
    'chinese': 'Chinese',
    'japanese': 'Japanese',
    'korean': 'Korean',
    'arabic': 'Arabic',
    'עברית': 'Hebrew', // Native Hebrew name
    'español': 'Spanish', // Native Spanish name
    'français': 'French', // Native French name
    'deutsch': 'German', // Native German name
    'italiano': 'Italian', // Native Italian name
    'português': 'Portuguese', // Native Portuguese name
    'русский': 'Russian', // Native Russian name
    '中文': 'Chinese', // Native Chinese name
    '日本語': 'Japanese', // Native Japanese name
    '한국어': 'Korean', // Native Korean name
    'العربية': 'Arabic' // Native Arabic name
  };
  
  return languageMap[normalizedLang] || language; // Return original if not found in map
}

export async function shouldEnhanceArticle(customerId: string): Promise<boolean> {
  // Enhancement is now enabled for ALL customers
  return true;
}

export async function enhanceArticleWithClaude(
  articleId: string,
  originalTitle: string,
  originalContent: string,
  customer: CustomerData,
  supabase: any
): Promise<{ title: string; content: string } | null> {
  try {
    console.log(`🎨 Starting Claude enhancement for article ${articleId}`);
    
    const strategySettings = customer.strategy_settings || {};
    const rawLanguage = strategySettings.language || 'English';
    // Normalize language to proper case for better prompt handling
    const language = normalizeLanguage(rawLanguage);
    
    const enhancementPrompt = `You are enhancing an AI-generated article to premium quality. 

Customer Context:
- Company: ${customer.company || 'the company'}
- Strategy Settings: ${JSON.stringify(strategySettings)}
- Language: ${language}

Original Article:
Title: ${originalTitle}
Content: ${originalContent}

Enhancement Task:
1. Improve flow, structure, and readability
2. Enrich with valuable insights and examples
3. Optimize language for engagement
4. Maintain original intent and key points
5. Add relevant information for comprehensiveness

IMPORTANT: Write entirely in ${language}.

Format response as:
ENHANCED_TITLE: [Improved title in ${language}]
ENHANCED_CONTENT: [Complete enhanced content in ${language}]`;

    console.log(`📡 Sending enhancement request to Claude for article ${articleId}`);

    const { data, error } = await supabase.functions.invoke('generate-articles', {
      body: {
        prompt: enhancementPrompt,
        maxTokens: 3000,
        temperature: 0.3,
        model: 'claude',
        language: language,
        isEnhancement: true
      }
    });

    if (error) {
      console.error('❌ Claude API error:', error);
      return null;
    }

    if (!data || !data.content) {
      console.error('❌ No content returned from Claude');
      return null;
    }

    const response = data.content || '';
    console.log(`📝 Claude response received for article ${articleId} (${response.length} chars)`);

    const titleMatch = response.match(/ENHANCED_TITLE:\s*(.+?)(?=ENHANCED_CONTENT:|$)/s);
    const contentMatch = response.match(/ENHANCED_CONTENT:\s*(.+)$/s);

    const enhancedTitle = titleMatch ? titleMatch[1].trim() : originalTitle;
    const enhancedContent = contentMatch ? contentMatch[1].trim() : originalContent;

    // Validate enhanced content quality
    if (!enhancedTitle || !enhancedContent || enhancedContent.length < 100) {
      console.warn('⚠️ Enhanced content appears invalid, will use original');
      return null;
    }

    // Update the article with enhanced content
    console.log(`💾 Updating article ${articleId} with enhanced content`);
    const { error: updateError } = await supabase
      .from('articles')
      .update({
        title: enhancedTitle,
        content: enhancedContent,
        enhanced_by: 'Claude',
        enhanced_at: new Date().toISOString()
      })
      .eq('id', articleId);

    if (updateError) {
      console.error('❌ Error updating enhanced article:', updateError);
      return null;
    }

    console.log(`✅ Article ${articleId} enhanced successfully with Claude`);
    return { title: enhancedTitle, content: enhancedContent };

  } catch (error) {
    console.error('❌ Claude enhancement error:', error);
    return null;
  }
}
