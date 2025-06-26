import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VideoData {
  video_id: string;
  title: string;
  channel_name: string;
  transcript: string;
  video_url?: string;
}

interface CustomerData {
  id: string;
  email: string;
  strategy_settings?: any;
  brand_settings?: any;
  website_analysis_data?: any;
  wordpress_url?: string;
  company?: string;
}

async function getApiKey(customerId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('api_keys')
    .select('api_key')
    .eq('customer_id', customerId)
    .single();

  if (error) {
    console.error('Error fetching API key:', error);
    return null;
  }

  return data ? data.api_key : null;
}

async function storeUsage(customerId: string, tokensUsed: number): Promise<void> {
  const { data, error } = await supabase
    .from('api_usage')
    .insert([
      { customer_id: customerId, tokens_used: tokensUsed }
    ]);

  if (error) {
    console.error('Error storing API usage:', error);
  }
}

async function checkUsageLimit(customerId: string): Promise<boolean> {
  const { data: usage, error: usageError } = await supabase
    .from('api_usage')
    .select('tokens_used')
    .eq('customer_id', customerId);

  if (usageError) {
    console.error('Error fetching API usage:', usageError);
    return false;
  }

  const totalTokensUsed = usage?.reduce((sum, item) => sum + (item.tokens_used || 0), 0) || 0;
  const limit = 100000; // Example limit

  return totalTokensUsed < limit;
}

async function analyzeWebsite(url: string): Promise<any> {
  try {
    const response = await fetch(`https://api.similarweb.com/v1/website/${url}/estimated-traffic?api_key=YOUR_API_KEY&format=json`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Website analysis error:', error);
    return null;
  }
}

async function fetchVideoTranscripts(channelId: string): Promise<VideoData[]> {
  // Mock implementation - replace with actual YouTube API calls
  console.log(`Fetching video transcripts for channel: ${channelId}`);
  
  // Simulate fetching multiple videos
  const mockVideos = [
    {
      video_id: 'mockVideo1',
      title: 'Mock Video Title 1',
      channel_name: 'Mock Channel',
      transcript: 'This is a mock transcript for video 1. It contains some interesting information.',
      video_url: 'https://youtube.com/watch?v=mockVideo1'
    },
    {
      video_id: 'mockVideo2',
      title: 'Mock Video Title 2',
      channel_name: 'Mock Channel',
      transcript: 'This is a mock transcript for video 2. It has even more exciting content.',
      video_url: 'https://youtube.com/watch?v=mockVideo2'
    }
  ];

  return mockVideos;
}

async function shouldEnhanceArticle(customerId: string): Promise<boolean> {
  try {
    const { data: customer, error } = await supabase
      .from('customers')
      .select('auto_enhance')
      .eq('id', customerId)
      .single();

    if (error || !customer) {
      console.log('Customer not found or error:', error);
      return false;
    }

    return customer.auto_enhance === true;
  } catch (error) {
    console.error('Error checking enhancement eligibility:', error);
    return false;
  }
}

async function enhanceArticleWithClaude(
  articleId: string,
  originalTitle: string,
  originalContent: string,
  customer: CustomerData
): Promise<{ title: string; content: string } | null> {
  try {
    console.log(`🎨 Starting Claude enhancement for article ${articleId}`);
    
    const strategySettings = customer.strategy_settings || {};
    const language = strategySettings.language || 'English';
    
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

async function generateArticlePreview(
  videoData: VideoData,
  customer: CustomerData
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

async function generateFullArticle(
  videoData: VideoData,
  customer: CustomerData,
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

// Add progress tracking helper function
async function addProgressEvent(
  articleId: string,
  customerId: string,
  eventType: string,
  progressPercentage: number,
  eventData?: any
) {
  try {
    const estimatedCompletion = new Date();
    
    // Calculate estimated completion based on event type
    switch (eventType) {
      case 'transcript_extracted':
        estimatedCompletion.setMinutes(estimatedCompletion.getMinutes() + 15);
        break;
      case 'ai_processing':
        estimatedCompletion.setMinutes(estimatedCompletion.getMinutes() + 10);
        break;
      case 'enhancement_started':
        estimatedCompletion.setMinutes(estimatedCompletion.getMinutes() + 5);
        break;
      case 'publishing':
        estimatedCompletion.setMinutes(estimatedCompletion.getMinutes() + 2);
        break;
      case 'completed':
        estimatedCompletion.setTime(Date.now());
        break;
      default:
        estimatedCompletion.setMinutes(estimatedCompletion.getMinutes() + 20);
    }

    const { error } = await supabase
      .from('processing_events')
      .insert({
        article_id: articleId,
        customer_id: customerId,
        event_type: eventType,
        progress_percentage: progressPercentage,
        estimated_completion: estimatedCompletion.toISOString(),
        event_data: eventData || {}
      });

    if (error) {
      console.error('Error adding progress event:', error);
    } else {
      console.log(`Progress event added: ${eventType} (${progressPercentage}%) for article ${articleId}`);
    }
  } catch (error) {
    console.error('Failed to add progress event:', error);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { customerId, customerEmail, previewMode = false, manual = false, generateFromPreview, previewData } = await req.json();

    console.log(`🚀 YouTube monitoring ${previewMode ? 'preview mode' : 'full mode'} triggered for customer ${customerEmail}`);

    // Get customer data with strategy settings
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .single();

    if (customerError || !customer) {
      throw new Error(`Customer not found: ${customerError?.message}`);
    }

    // Log the language setting for debugging
    const language = customer.strategy_settings?.language || 'English';
    console.log(`📝 Content language set to: ${language}`);

    // Check if customer has auto-enhancement enabled
    const shouldEnhance = await shouldEnhanceArticle(customerId);
    if (shouldEnhance) {
      console.log(`🎯 Customer ${customerEmail} has auto-enhancement enabled (plan: ${customer.plan})`);
    } else {
      console.log(`ℹ️ Customer ${customerEmail} not eligible for enhancement (plan: ${customer.plan}, auto_enhance: ${customer.auto_enhance})`);
    }

    // Fetch YouTube channels for the customer
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('customer_id', customerId)
      .eq('active_status', true);

    if (channelsError) {
      throw new Error(`Error fetching YouTube channels: ${channelsError.message}`);
    }

    if (!channels || channels.length === 0) {
      console.warn(`No active YouTube channels found for customer ${customerEmail}. Skipping.`);
      return new Response(JSON.stringify({
        success: true,
        message: 'No active YouTube channels found. Please add some channels first.',
        articlesCreated: 0,
        previewsCreated: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let videos: VideoData[] = [];
    for (const channel of channels) {
      try {
        const channelVideos = await fetchVideoTranscripts(channel.channel_id);
        videos = videos.concat(channelVideos);
      } catch (error) {
        console.error(`Error fetching videos for channel ${channel.channel_name}:`, error);
      }
    }

    if (generateFromPreview) {
      // Generate article from approved preview
      const { data: preview, error: previewError } = await supabase
        .from('article_previews')
        .select('*')
        .eq('id', generateFromPreview)
        .single();

      if (previewError || !preview) {
        throw new Error(`Preview not found: ${previewError?.message}`);
      }

      const videoData = videos.find(v => v.video_id === preview.video_id);
      if (!videoData) {
        throw new Error(`Video data not found for preview ${generateFromPreview}`);
      }

      try {
        console.log(`📝 Generating article from preview ${generateFromPreview}`);
        
        // Add progress event: AI processing started
        await addProgressEvent(generateFromPreview, customerId, 'ai_processing', 50, {
          stage: 'article_generation',
          preview_id: generateFromPreview
        });

        const articleResult = await generateFullArticle(videoData, customer, preview);

        const { data: article, error: articleError } = await supabase
          .from('articles')
          .insert({
            customer_id: customerId,
            title: articleResult.title,
            content: articleResult.content,
            excerpt: articleResult.excerpt,
            video_id: videoData.video_id,
            channel_name: videoData.channel_name,
            status: 'pending'
          })
          .select()
          .single();

        if (articleError) {
          // Add error progress event
          await addProgressEvent(generateFromPreview, customerId, 'error', 0, {
            error: articleError.message,
            stage: 'article_creation'
          });
          throw new Error(`Error inserting article: ${articleError.message}`);
        }

        console.log(`✅ Created article ${article.id}: ${articleResult.title}`);

        // Enhancement Logic: If customer is eligible, enhance the article
        if (shouldEnhance && article) {
          console.log(`🎨 Starting article enhancement for ${article.id}`);
          
          // Add progress event: Enhancement started
          await addProgressEvent(article.id, customerId, 'enhancement_started', 75, {
            stage: 'enhancement',
            service: 'claude'
          });
          
          const enhancementResult = await enhanceArticleWithClaude(
            article.id,
            articleResult.title,
            articleResult.content,
            customer
          );

          if (enhancementResult) {
            console.log(`✅ Article ${article.id} enhanced successfully`);
          } else {
            console.log(`⚠️ Article ${article.id} enhancement failed, keeping original content`);
          }
        }

        // Add completion progress event
        await addProgressEvent(article.id, customerId, 'completed', 100, {
          stage: 'completed',
          enhanced: shouldEnhance,
          word_count: articleResult.content.split(' ').length
        });

        // Update the preview with the article ID
        const { error: updateError } = await supabase
          .from('article_previews')
          .update({ article_id: article.id })
          .eq('id', generateFromPreview);

        if (updateError) {
          console.error('❌ Error updating article_previews:', updateError);
        }

        return new Response(JSON.stringify({
          success: true,
          articleId: article.id,
          enhanced: shouldEnhance,
          language: language
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      } catch (error) {
        console.error('❌ Error generating article from preview:', error);
        
        // Add error progress event
        await addProgressEvent(generateFromPreview, customerId, 'error', 0, {
          error: error.message,
          stage: 'generation_failed'
        });
        
        throw error;
      }
    }

    let articlesCreated = 0;
    let previewsCreated = 0;

    // Process videos based on mode
    if (previewMode) {
      // Generate previews only
      for (const video of videos) {
        try {
          const previewResult = await generateArticlePreview(video, customer);
          
          const { error: insertError } = await supabase
            .from('article_previews')
            .insert({
              customer_id: customerId,
              video_id: video.video_id,
              channel_name: video.channel_name,
              video_title: video.title,
              video_url: video.video_url,
              suggested_title: previewResult.suggested_title,
              summary: previewResult.summary,
              strategic_value: previewResult.strategic_value,
              strategic_fit: previewResult.strategic_fit,
              status: 'pending'
            });

          if (insertError) {
            console.error('Error inserting preview:', insertError);
          } else {
            console.log(`✅ Created preview: ${previewResult.suggested_title} for customer ${customerEmail}`);
            previewsCreated++;
          }
        } catch (error) {
          console.error(`Error generating preview for video ${video.video_id}:`, error);
        }
      }
    } else {
      // Generate full articles
      for (const video of videos) {
        try {
          console.log(`📝 Generating article for video: ${video.title}`);
          
          // Create a temporary article ID for progress tracking
          const tempArticleId = crypto.randomUUID();
          
          // Add progress event: Transcript extracted
          await addProgressEvent(tempArticleId, customerId, 'transcript_extracted', 20, {
            video_id: video.video_id,
            video_title: video.title
          });

          // Add progress event: AI processing
          await addProgressEvent(tempArticleId, customerId, 'ai_processing', 50, {
            stage: 'article_generation'
          });

          const articleResult = await generateFullArticle(video, customer, previewData);
          
          const { data: article, error: insertError } = await supabase
            .from('articles')
            .insert({
              customer_id: customerId,
              title: articleResult.title,
              content: articleResult.content,
              excerpt: articleResult.excerpt,
              video_id: video.video_id,
              channel_name: video.channel_name,
              status: 'pending'
            })
            .select()
            .single();

          if (insertError) {
            console.error('❌ Error inserting article:', insertError);
            
            // Add error progress event
            await addProgressEvent(tempArticleId, customerId, 'error', 0, {
              error: insertError.message,
              stage: 'article_creation'
            });
            
            continue;
          } 

          console.log(`✅ Created article ${article.id}: ${articleResult.title} for customer ${customerEmail} in ${language}`);
          articlesCreated++;

          // Enhancement Logic: If customer is eligible, enhance the article
          if (shouldEnhance && article) {
            console.log(`🎨 Starting article enhancement for ${article.id}`);
            
            // Add progress event: Enhancement started
            await addProgressEvent(article.id, customerId, 'enhancement_started', 75, {
              stage: 'enhancement',
              service: 'claude'
            });
            
            const enhancementResult = await enhanceArticleWithClaude(
              article.id,
              articleResult.title,
              articleResult.content,
              customer
            );

            if (enhancementResult) {
              console.log(`✅ Article ${article.id} enhanced successfully with Claude`);
            } else {
              console.log(`⚠️ Article ${article.id} enhancement failed, keeping original GPT content`);
            }
          }

          // Add completion progress event
          await addProgressEvent(article.id, customerId, 'completed', 100, {
            stage: 'completed',
            enhanced: shouldEnhance,
            word_count: articleResult.content.split(' ').length
          });

        } catch (error) {
          console.error(`❌ Error generating article for video ${video.video_id}:`, error);
        }
      }
    }

    console.log(`🎉 ${previewMode ? 'preview' : 'article'} monitoring cycle complete for customer ${customerEmail}. Created ${articlesCreated} articles and ${previewsCreated} previews`);

    return new Response(JSON.stringify({
      success: true,
      articlesCreated,
      previewsCreated,
      enhanced: shouldEnhance,
      language: language
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ YouTube monitor error:', error);
    return new Response(JSON.stringify({ 
      error: error.message,
      success: false 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
