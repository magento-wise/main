
import { supabase } from '@/integrations/supabase/client';

export interface ArticlePreview {
  id?: string;
  customer_id: string;
  video_id: string;
  channel_name?: string;
  video_title?: string;
  video_url?: string;
  suggested_title: string;
  summary: string;
  strategic_value: string;
  strategic_fit?: string;
  status: 'pending' | 'approved' | 'rejected';
  client_feedback?: string;
  created_at?: string;
  updated_at?: string;
  approved_at?: string;
  article_id?: string;
}

export class ArticlePreviewService {
  static async generatePreview(
    videoData: {
      video_id: string;
      title: string;
      channel_name: string;
      transcript: string;
      video_url?: string;
    },
    customerId: string,
    strategySettings: any
  ): Promise<string> {
    const prompt = `Based on the following video content and strategy settings, generate a strategic article preview.

Video Title: ${videoData.title}
Channel: ${videoData.channel_name}
Transcript: ${videoData.transcript.substring(0, 2000)}...

Strategy Settings: ${JSON.stringify(strategySettings, null, 2)}

Generate a response in this EXACT format (use [title] markers only, no HTML or markdown):

[title]Suggested Article Title[/title]
[A compelling, SEO-optimized title that aligns with the strategy]

[title]Summary[/title]
[3-5 sentence overview of the article's value and main content points]

[title]Why This Article is Valuable for the Client[/title]
[Personalized justification based on client goals, strategy settings, and how this content fits their business objectives]

Keep the response under 500 tokens total.`;

    try {
      const { data, error } = await supabase.functions.invoke('generate-articles', {
        body: {
          prompt,
          maxTokens: 500,
          temperature: 0.7,
          isPreview: true
        }
      });

      if (error) throw error;
      return data.content || '';
    } catch (error) {
      console.error('Preview generation error:', error);
      throw error;
    }
  }

  static parsePreviewResponse(response: string): {
    suggested_title: string;
    summary: string;
    strategic_value: string;
  } {
    const titleMatch = response.match(/\[title\]Suggested Article Title\[\/title\]\s*([^[]+)/);
    const summaryMatch = response.match(/\[title\]Summary\[\/title\]\s*([^[]+)/);
    const valueMatch = response.match(/\[title\]Why This Article is Valuable for the Client\[\/title\]\s*([^[]+)/);

    return {
      suggested_title: titleMatch ? titleMatch[1].trim() : 'Generated Article Title',
      summary: summaryMatch ? summaryMatch[1].trim() : 'Article summary not available',
      strategic_value: valueMatch ? valueMatch[1].trim() : 'Strategic value assessment not available'
    };
  }

  static async createPreview(previewData: Omit<ArticlePreview, 'id' | 'created_at' | 'updated_at'>): Promise<ArticlePreview> {
    const { data, error } = await supabase
      .from('article_previews')
      .insert(previewData)
      .select()
      .single();

    if (error) throw error;
    return data as ArticlePreview;
  }

  static async getPreviewsForCustomer(customerId: string): Promise<ArticlePreview[]> {
    const { data, error } = await supabase
      .from('article_previews')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []) as ArticlePreview[];
  }

  static async updatePreviewStatus(
    previewId: string, 
    status: 'approved' | 'rejected',
    feedback?: string
  ): Promise<void> {
    const updateData: any = { 
      status,
      ...(feedback && { client_feedback: feedback }),
      ...(status === 'approved' && { approved_at: new Date().toISOString() })
    };

    const { error } = await supabase
      .from('article_previews')
      .update(updateData)
      .eq('id', previewId);

    if (error) throw error;
  }

  static determineStrategicFit(strategySettings: any, content: string): string {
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
}
