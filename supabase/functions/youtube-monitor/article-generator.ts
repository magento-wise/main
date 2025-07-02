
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
Video Views: ${videoData.views || 0}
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
    console.log(`🎯 Generating preview for video: ${videoData.title}`);
    
    const { data, error } = await supabase.functions.invoke('generate-articles', {
      body: {
        prompt,
        maxTokens: 500,
        temperature: 0.7,
        isPreview: true,
        language: language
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
  const language = strategySettings.language || 'English';
  
  console.log(`📝 Starting full article generation for: ${videoData.title}`);
  console.log(`📊 Video stats: ${videoData.views || 0} views, ${videoData.duration || 'unknown'} duration`);
  console.log(`🎯 Target language: ${language}`);
  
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
- Content Goals: ${strategySettings.contentGoal || 'Informative content'}

**CRITICAL REQUIREMENTS:**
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
      console.error('❌ No content returned from generate-articles function');
      throw new Error('No content generated');
    }

    console.log(`✅ Article content generated successfully (${data.content.length} characters)`);
    
    const parsedArticle = parseArticleResponse(data.content, videoData, language);
    
    // Ensure we have substantive content
    if (parsedArticle.content.length < 500) {
      console.warn('⚠️ Generated content is too short, creating fallback article');
      return createFallbackArticle(videoData, customer, language);
    }
    
    console.log(`🎉 Final article ready: "${parsedArticle.title}" (${parsedArticle.content.length} chars)`);
    return parsedArticle;
    
  } catch (error) {
    console.error('❌ Article generation failed:', error);
    // Create fallback article instead of failing
    return createFallbackArticle(videoData, customer, language);
  }
}

function parseArticleResponse(response: string, videoData: VideoData, language: string): { title: string; content: string; excerpt: string } {
  try {
    const titleMatch = response.match(/TITLE:\s*(.+?)(?=EXCERPT:|$)/s);
    const excerptMatch = response.match(/EXCERPT:\s*(.+?)(?=CONTENT:|$)/s);
    const contentMatch = response.match(/CONTENT:\s*(.+)$/s);

    const title = titleMatch ? titleMatch[1].trim() : `${videoData.title} - Key Insights`;
    const excerpt = excerptMatch ? excerptMatch[1].trim() : generateDefaultExcerpt(videoData, language);
    const content = contentMatch ? contentMatch[1].trim() : response;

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

  return { title, content, excerpt };
}

function generateDefaultExcerpt(videoData: VideoData, language: string): string {
  const isHebrew = language.toLowerCase().includes('hebrew');
  
  if (isHebrew) {
    return `תובנות מרכזיות מהווידאו "${videoData.title}" של ${videoData.channel_name}`;
  }
  
  return `Key insights from "${videoData.title}" by ${videoData.channel_name}`;
}

function generateKeyPointsFromTranscript(transcript: string, language: string): string {
  const isHebrew = language.toLowerCase().includes('hebrew');
  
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
