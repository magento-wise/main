
import { VideoData, CustomerData } from './types.ts';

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

export async function generateArticlePreview(
  videoData: VideoData,
  customer: CustomerData,
  supabase: any
): Promise<{ suggested_title: string; summary: string; strategic_value: string; strategic_fit: string }> {
  const strategySettings = customer.strategy_settings || {};
  const rawLanguage = strategySettings.language || 'English';
  // Normalize language to proper case for better prompt handling
  const language = normalizeLanguage(rawLanguage);
  
  console.log(`🎯 Generating preview for video: ${videoData.title}`);
  
  // Try to get the latest Article Reviews Prompt from database
  let customPrompt = '';
  try {
    const { data: ownerConfigs, error } = await supabase
      .from('owner_config')
      .select('global_settings')
      .limit(1);

    const ownerConfig = ownerConfigs?.[0];

    if (!error && ownerConfig?.global_settings) {
      const globalSettings = ownerConfig.global_settings as Record<string, any>;
      customPrompt = globalSettings?.article_reviews_prompt || '';
    }
  } catch (error) {
    console.log('⚠️ Could not fetch Article Reviews Prompt:', error);
  }

  let finalPrompt = '';
  
  if (customPrompt && customPrompt.trim()) {
    console.log('📋 Using updated Article Reviews Prompt from database');
    
    // Replace template variables in the custom prompt
    finalPrompt = customPrompt
      .replace(/\{\{video_title\}\}/g, videoData.title || 'Untitled')
      .replace(/\{\{channel_name\}\}/g, videoData.channel_name || 'Unknown Channel')
      .replace(/\{\{transcript\}\}/g, videoData.transcript?.substring(0, 2000) || 'No transcript available');
  } else {
    console.log('📋 Using default Article Reviews Prompt (no custom prompt found)');
    
    // Default fallback prompt
    finalPrompt = `Based on the following video content and strategy settings, generate a strategic article preview in ${language}.

Video Title: ${videoData.title}
Channel: ${videoData.channel_name}
Video Views: ${videoData.views || 0}
Transcript: ${videoData.transcript?.substring(0, 2000) || 'No transcript available'}...

Strategy Settings: ${JSON.stringify(strategySettings, null, 2)}

Generate a response in this EXACT format (use [title] markers only, no HTML or markdown) in ${language}:

[title]Suggested Article Title[/title]
[A compelling, SEO-optimized title that aligns with the strategy in ${language}]

[title]Summary[/title]
[3-5 sentence overview of the article's value and main content points in ${language}]

[title]Why This Article is Valuable for the Client[/title]
[Personalized justification based on client goals, strategy settings, and how this content fits their business objectives in ${language}]

Keep the response under 500 tokens total and write everything in ${language}.`;
  }

  try {    
    const { data, error } = await supabase.functions.invoke('generate-articles', {
      body: {
        prompt: finalPrompt,
        maxTokens: 500,
        temperature: 0.7,
        isPreview: true,
        language: language,
        userId: customer.user_id,
        videoData: {
          title: videoData.title,
          channel: videoData.channel_name,
          views: videoData.views
        }
      }
    });

    if (error) {
      console.error('Preview generation error:', error);
      throw error;
    }
    
    const response = data.content || '';
    console.log(`✅ Preview generated successfully for: ${videoData.title}`);
    return parsePreviewResponse(response, strategySettings);
  } catch (error) {
    console.error('Preview generation error:', error);
    // Return fallback preview
    return {
      suggested_title: `${videoData.title} - Insights and Analysis`,
      summary: `Key insights from ${videoData.channel_name}'s video covering important topics and actionable strategies.`,
      strategic_value: `This content aligns with your ${strategySettings.contentGoal || 'business'} objectives and provides valuable insights for your audience.`,
      strategic_fit: determineStrategicFit(strategySettings, videoData.title)
    };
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
  const rawLanguage = strategySettings.language || 'English';
  // Normalize language to proper case for better prompt handling
  const language = normalizeLanguage(rawLanguage);
  
  console.log(`📝 Starting full article generation for: ${videoData.title}`);
  console.log(`📊 Video stats: ${videoData.views || 0} views, ${videoData.duration || 'unknown'} duration`);
  console.log(`🎯 Target language: ${language}`);
  
  // Try to get the latest Article Structure & Formatting Prompt from database
  let structurePrompt = '';
  try {
    const { data: ownerConfigs, error } = await supabase
      .from('owner_config')
      .select('global_settings')
      .limit(1);

    const ownerConfig = ownerConfigs?.[0];

    if (!error && ownerConfig?.global_settings) {
      const globalSettings = ownerConfig.global_settings as Record<string, any>;
      structurePrompt = globalSettings?.article_structure_prompt || '';
    }
  } catch (error) {
    console.log('⚠️ Could not fetch Article Structure Prompt:', error);
  }

  let basePrompt = `Create a comprehensive, engaging blog article in ${language} based on this YouTube video content.

**Video Information:**
- Title: ${videoData.title}
- Channel: ${videoData.channel_name}
- Views: ${videoData.views || 0}
- Duration: ${videoData.duration || 'Unknown'}
- URL: ${videoData.video_url}

**Content Strategy Settings:**
${JSON.stringify(strategySettings, null, 2)}

**Full Video Transcript:**
${videoData.transcript}

**Customer Context:**
- Company: ${customer.company || 'the company'}
- Website: ${customer.wordpress_url || 'N/A'}
- Target Audience: ${customer.audience_challenges?.join(', ') || 'General audience'}
- Content Goals: ${strategySettings.contentGoal || 'Informative content'}`;

  // Check if Hebrew language is specified (case-insensitive)
  const isHebrew = language.toLowerCase().includes('hebrew') || language.toLowerCase().includes('עברית') || language.toLowerCase() === 'hebrew';
  
  if (isHebrew) {
    basePrompt = `צור מאמר בלוג מקיף ומעניין בעברית על בסיס תוכן הווידאו הזה מיוטיוב.

**מידע על הווידאו:**
- כותרת: ${videoData.title}
- ערוץ: ${videoData.channel_name}
- צפיות: ${videoData.views || 0}
- משך: ${videoData.duration || 'לא ידוע'}
- קישור: ${videoData.video_url}

**הגדרות אסטרטגיית תוכן:**
${JSON.stringify(strategySettings, null, 2)}

**תמלול מלא של הווידאו:**
${videoData.transcript}

**הקשר לקוח:**
- חברה: ${customer.company || 'החברה'}
- אתר: ${customer.wordpress_url || 'לא זמין'}
- קהל יעד: ${customer.audience_challenges?.join(', ') || 'קהל כללי'}
- יעדי תוכן: ${strategySettings.contentGoal || 'תוכן אינפורמטיבי'}`;
  }

  // Apply Article Structure & Formatting Prompt if available
  if (structurePrompt && structurePrompt.trim()) {
    console.log('📋 Using Article Structure & Formatting Prompt from database');
    basePrompt += `\n\n**ARTICLE STRUCTURE & FORMATTING GUIDELINES:**
${structurePrompt}`;
  } else {
    console.log('📋 Using default article structure requirements');
    
    if (isHebrew) {
      basePrompt += `\n\n**דרישות קריטיות:**
1. כתוב את כל המאמר בעברית בלבד - חובה מוחלטת!
2. צור כותרת משכנעת ומותאמת לקידום באתר
3. כתוב מאמר מקיף של לפחות 800 מיליم
4. כלול הקדמה מעניינת וסיכום חזק
5. בנה עם כותרות וכותרות משנה ברורות
6. ספק תובנות ישימות ולקחים מעשיים
7. כלול דוגמאות והסברים רלוונטיים
8. שמור על הטון והסגנון המצוינים בהגדרות האסטרטגיה
9. אופטימיזציה לקהל היעד ויעדי התוכן
10. כלול תקציר קצר (150-200 תווים)

**מבנה המאמר:**
- כותרת משכנעת
- הקדמה מעניינת
- 3-5 סעיפים עיקריים עם כותרות משנה
- תובנות ישימות לאורך המאמר
- סיכום חזק עם קול קורא לפעולה
- ציון מקור

**סטנדרטים איכות תוכן:**
- מינימום 800 מיליים
- סגנון כתיבה ברור ומעניין
- דקדוק ואיות נכונים
- זרימה וסדר הגיוני
- תוכן בעל ערך וישים
- ידידותי לקידום אתר ללא מילוי יתר של מילות מפתח`;
    } else {
      basePrompt += `\n\n**CRITICAL REQUIREMENTS:**
1. Write the ENTIRE article in ${language}
2. Create a compelling, SEO-optimized title
3. Write a comprehensive article of at least 800 words
4. Include an engaging introduction and strong conclusion
5. Structure with clear headings and subheadings
6. Provide actionable insights and takeaways
7. Include relevant examples and explanations
8. Maintain the tone and style specified in strategy settings
9. Optimize for the target audience and content goals
10. Include a brief excerpt (150-200 characters)

**Article Structure:**
- Compelling headline
- Engaging introduction
- 3-5 main sections with subheadings
- Actionable insights throughout
- Strong conclusion with call-to-action
- Source attribution

**Content Quality Standards:**
- Minimum 800 words
- Clear, engaging writing style
- Proper grammar and spelling
- Logical flow and structure
- Valuable, actionable content
- SEO-friendly without keyword stuffing`;
    }
  }

  // Add preview feedback if available
  if (previewData?.client_feedback) {
    basePrompt += `\n\n**Client Feedback Integration:**
"${previewData.client_feedback}"
Please incorporate this feedback into the article structure and content.`;
  }

  basePrompt += `\n\n**Output Format:**
TITLE: [SEO-optimized article title in ${language}]
EXCERPT: [Brief, engaging summary in ${language} (150-200 characters)]
CONTENT: [Complete article content in ${language} with proper structure and formatting]

Generate the complete article now:`;

  if (isHebrew) {
    basePrompt += `\n\n**פורמט פלט:**
TITLE: [כותרת מאמר מותאמת קידום אתר בעברית]
EXCERPT: [תקציר קצר ומעניין בעברית (150-200 תווים)]
CONTENT: [תוכן מאמר מלא בעברית עם מבנה ועיצוב נכון]

צור את המאמר המלא עכשיו:`;
  }

  try {
    console.log(`🤖 Calling generate-articles function...`);
    
    const { data, error } = await supabase.functions.invoke('generate-articles', {
      body: {
        prompt: basePrompt,
        maxTokens: 3000,
        temperature: 0.7,
        language: language,
        isFullArticle: true,
        videoData: {
          title: videoData.title,
          channel: videoData.channel_name,
          views: videoData.views,
          url: videoData.video_url
        }
      }
    });

    if (error) {
      console.error('❌ Article generation error:', error);
      throw error;
    }

    if (!data || !data.content) {
      console.error('❌ CRITICAL: No content returned from generate-articles function');
      console.error('❌ Edge function response:', data);
      throw new Error('No content generated - Edge function returned empty data');
    }

    console.log(`✅ Article content generated successfully (${data.content.length} characters)`);
    console.log(`📋 Raw content from edge function (first 300 chars): "${data.content.substring(0, 300)}..."`);
    
    // Log token usage if available
    if (data.tokenUsage) {
      console.log(`📊 Token usage from generation: ${data.tokenUsage.prompt_tokens} + ${data.tokenUsage.completion_tokens} = ${data.tokenUsage.total_tokens} tokens`);
    }
    
    console.log(`🔍 Starting content parsing...`);
    const parsedArticle = parseArticleResponse(data.content, videoData, language);
    
    // Comprehensive content validation
    console.log(`🔍 VALIDATION: Checking article quality...`);
    console.log(`  - Title length: ${parsedArticle.title.length}`);
    console.log(`  - Excerpt length: ${parsedArticle.excerpt.length}`);
    console.log(`  - Content length: ${parsedArticle.content.length}`);
    console.log(`  - Content has structure: ${parsedArticle.content.includes('\n\n')}`);
    
    if (parsedArticle.content.length < 500) {
      console.error('❌ VALIDATION FAILED: Generated content too short - creating fallback article');
      console.error(`❌ Content preview: "${parsedArticle.content.substring(0, 200)}..."`);
      return createFallbackArticle(videoData, customer, language);
    }
    
    if (parsedArticle.title.length < 10) {
      console.error('❌ VALIDATION FAILED: Title too short - creating fallback article');
      return createFallbackArticle(videoData, customer, language);
    }
    
    console.log(`✅ VALIDATION PASSED: Article quality meets requirements`);
    console.log(`🎉 Final article ready: "${parsedArticle.title}" (${parsedArticle.content.length} chars)`);
    
    // Final log before returning
    console.log(`📤 RETURNING: Article data to be saved to database:`);
    console.log(`  - Title: "${parsedArticle.title}"`);
    console.log(`  - Excerpt: "${parsedArticle.excerpt}"`);
    console.log(`  - Content: ${parsedArticle.content.length} characters`);
    
    return parsedArticle;
    
  } catch (error) {
    console.error('❌ CRITICAL: Article generation failed completely:', error);
    console.error('❌ Error details:', {
      message: error.message,
      stack: error.stack,
      videoTitle: videoData.title,
      language: language
    });
    console.log('🔄 FALLBACK: Creating fallback article due to generation failure');
    return createFallbackArticle(videoData, customer, language);
  }
}

function parseArticleResponse(response: string, videoData: VideoData, language: string): { title: string; content: string; excerpt: string } {
  try {
    console.log(`🔍 PARSING: Starting to parse article response (${response.length} chars)`);
    console.log(`📋 PARSING: Raw response preview: "${response.substring(0, 500)}..."`);
    
    // Enhanced regex parsing with detailed logging
    const titleMatch = response.match(/TITLE:\s*(.+?)(?=EXCERPT:|CONTENT:|$)/s);
    const excerptMatch = response.match(/EXCERPT:\s*(.+?)(?=CONTENT:|$)/s);
    const contentMatch = response.match(/CONTENT:\s*(.+)$/s);

    console.log(`🔍 PARSING: Regex match results:`);
    console.log(`  - Title match: ${!!titleMatch} - "${titleMatch?.[1]?.substring(0, 100) || 'NO MATCH'}"`);
    console.log(`  - Excerpt match: ${!!excerptMatch} - "${excerptMatch?.[1]?.substring(0, 100) || 'NO MATCH'}"`);
    console.log(`  - Content match: ${!!contentMatch} - Length: ${contentMatch?.[1]?.length || 0}`);

    const title = titleMatch ? titleMatch[1].trim() : `${videoData.title} - Key Insights`;
    const excerpt = excerptMatch ? excerptMatch[1].trim() : generateDefaultExcerpt(videoData, language);
    const content = contentMatch ? contentMatch[1].trim() : response;

    // Critical validation
    if (!title || title.length === 0) {
      console.error('❌ PARSING ERROR: Empty title after parsing');
      throw new Error('Failed to extract valid title');
    }
    
    if (!content || content.length === 0) {
      console.error('❌ PARSING ERROR: Empty content after parsing');
      throw new Error('Failed to extract valid content');
    }

    console.log(`✅ PARSING: Successfully extracted:`);
    console.log(`  - Title: "${title}" (${title.length} chars)`);
    console.log(`  - Excerpt: "${excerpt}" (${excerpt.length} chars)`);
    console.log(`  - Content: ${content.length} chars`);

    // Show fallback usage
    if (!titleMatch) console.warn(`⚠️ PARSING: Using fallback title`);
    if (!excerptMatch) console.warn(`⚠️ PARSING: Using fallback excerpt`);
    if (!contentMatch) console.warn(`⚠️ PARSING: Using entire response as content`);

    // Ensure content has proper structure
    let finalContent = content;
    if (!finalContent.includes('\n\n') && finalContent.length > 200) {
      // Add basic structure if missing
      const sentences = finalContent.split('. ');
      const chunks = [];
      for (let i = 0; i < sentences.length; i += 3) {
        chunks.push(sentences.slice(i, i + 3).join('. '));
      }
      finalContent = chunks.join('\n\n');
    }

    // Add source attribution
    finalContent += `\n\n---\n\n**Source:** This article is based on content from [${videoData.channel_name}](${videoData.video_url})`;

    return {
      title,
      content: finalContent,
      excerpt
    };
  } catch (error) {
    console.error('Error parsing article response:', error);
    return {
      title: `${videoData.title} - Analysis`,
      content: response || 'Content generation failed',
      excerpt: generateDefaultExcerpt(videoData, language)
    };
  }
}

function createFallbackArticle(videoData: VideoData, customer: CustomerData, language: string): { title: string; content: string; excerpt: string } {
  console.log(`🔄 FALLBACK: Creating fallback article for "${videoData.title}"`);
  
  const title = `${videoData.title} - Key Insights`;
  const excerpt = generateDefaultExcerpt(videoData, language);
  
  const content = `# ${title}

## Introduction

This article provides key insights from the video "${videoData.title}" by ${videoData.channel_name}.

## Key Points

${generateKeyPointsFromTranscript(videoData.transcript, language)}

## Conclusion

The insights shared in this video by ${videoData.channel_name} provide valuable information for viewers interested in this topic.

---

**Source:** This article is based on content from [${videoData.channel_name}](${videoData.video_url})

**Video Statistics:** ${videoData.views || 0} views`;

  console.log(`✅ FALLBACK: Created fallback article (${content.length} chars)`);
  console.log(`📤 FALLBACK: Returning fallback data:`);
  console.log(`  - Title: "${title}"`);
  console.log(`  - Excerpt: "${excerpt}"`);
  console.log(`  - Content: ${content.length} characters`);

  return { title, content, excerpt };
}

function generateDefaultExcerpt(videoData: VideoData, language: string): string {
  const isHebrew = language.toLowerCase().includes('hebrew') || language.toLowerCase() === 'hebrew';
  
  if (isHebrew) {
    return `תובנות מרכזיות מהווידאו "${videoData.title}" של ${videoData.channel_name}`;
  }
  
  return `Key insights from "${videoData.title}" by ${videoData.channel_name}`;
}

function generateKeyPointsFromTranscript(transcript: string, language: string): string {
  const isHebrew = language.toLowerCase().includes('hebrew') || language.toLowerCase() === 'hebrew';
  
  // Extract key sentences from transcript
  const sentences = transcript.split(/[.!?]+/).filter(s => s.trim().length > 20);
  const keyPoints = sentences.slice(0, 5).map(sentence => `- ${sentence.trim()}`);
  
  if (keyPoints.length === 0) {
    return isHebrew ? 
      '- תוכן מעמיק ומועיל לצופים\n- מידע רלוונטי ומעודכן\n- תובנות מעשיות ליישום' :
      '- Valuable and insightful content for viewers\n- Relevant and up-to-date information\n- Practical insights for implementation';
  }
  
  return keyPoints.join('\n');
}
