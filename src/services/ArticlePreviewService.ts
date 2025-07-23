
import { supabase } from '@/integrations/supabase/client';

export interface ArticlePreview {
  id?: string;
  user_id: string;
  customer_id: string;
  video_id: string;
  video_uuid?: string;
  video_duration?: string;
  video_title?: string;
  video_url?: string;
  suggested_title: string;
  summary: string;
  strategic_value: string;
  strategic_fit?: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected' | 'generating' | 'completed' | 'published' | 'failed';
  client_feedback?: string;
  created_at?: string;
  updated_at?: string;
  approved_at?: string;
  moved_to_generation_at?: string;
  generation_article_id?: string;
  article_id?: string;
  preview_data?: string; // JSON string containing AI-generated preview data
}

// Type guard function to safely cast database results
function validatePreviewStatus(status: string): 'draft' | 'pending' | 'approved' | 'rejected' | 'generating' | 'completed' | 'published' | 'failed' {
  if (status === 'draft' || status === 'pending' || status === 'approved' || status === 'rejected' || status === 'generating' || status === 'completed' || status === 'published' || status === 'failed') {
    return status as 'draft' | 'pending' | 'approved' | 'rejected' | 'generating' | 'completed' | 'published' | 'failed';
  }
  return 'pending'; // Default fallback
}

function mapDatabaseToPreview(dbResult: any): ArticlePreview {
  return {
    ...dbResult,
    status: validatePreviewStatus(dbResult.status)
  };
}

export class ArticlePreviewService {
  static async getPreviewsForUser(): Promise<ArticlePreview[]> {
    console.log('Fetching previews for authenticated user');
    
    // RLS automatically filters by auth.uid() = user_id, no need to manually filter
    const { data, error } = await supabase
      .from('article_previews')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching previews:', error);
      throw error;
    }

    console.log('Fetched previews:', data);
    return (data || []).map(mapDatabaseToPreview);
  }

  static async updatePreviewStatus(
    previewId: string, 
    status: 'approved' | 'rejected',
    feedback?: string
  ): Promise<void> {
    console.log('Updating preview status:', { previewId, status, feedback });
    
    // First check if the preview still exists
    const { data: existingPreview, error: checkError } = await supabase
      .from('article_previews')
      .select('id, status')
      .eq('id', previewId)
      .single();

    if (checkError || !existingPreview) {
      console.warn('Preview not found or already processed:', previewId);
      // Return silently instead of throwing error for better UX
      return;
    }

    // If preview is already in the target status, no need to update
    if (existingPreview.status === status) {
      console.log('Preview already in target status:', status);
      return;
    }
    
    if (status === 'approved') {
      // Import and use hierarchical approval integration
      try {
        const { approvePreviewWithHierarchicalPrompts } = await import('@/lib/prompt-system/approval-integration');
        const result = await approvePreviewWithHierarchicalPrompts(previewId, feedback);
        
        if (!result.success) {
          console.warn('⚠️ Hierarchical approval failed, falling back to direct approval:', result.message);
          // Fallback to direct approval
          const { data, error } = await supabase.rpc('approve_preview_safely', {
            preview_id: previewId
          });

          if (error) {
            if (error.message?.includes('Preview not found')) {
              console.warn('Preview no longer exists, skipping approval:', previewId);
              return;
            }
            throw error;
          }
        }
        
        console.log('✅ Preview approved with hierarchical prompts:', result.message);
        return;
        
      } catch (error: any) {
        console.error('❌ Hierarchical approval failed completely, using fallback:', error.message);
        // Final fallback to direct approval
        const { data, error: fallbackError } = await supabase.rpc('approve_preview_safely', {
          preview_id: previewId
        });

        if (fallbackError) {
          if (fallbackError.message?.includes('Preview not found')) {
            console.warn('Preview no longer exists, skipping approval:', previewId);
            return;
          }
          throw fallbackError;
        }
        
        console.log('✅ Preview approved using fallback method');
        return;
      }
    }

    // For rejected status, use direct update
    const updateData: any = { 
      status,
      updated_at: new Date().toISOString(),
      ...(feedback && { client_feedback: feedback })
    };

    const { error } = await supabase
      .from('article_previews')
      .update(updateData)
      .eq('id', previewId);

    if (error) {
      console.error('Error updating preview status:', error);
      throw error;
    }

    console.log('Preview status updated successfully');
  }

  static async createPreview(previewData: Omit<ArticlePreview, 'id' | 'created_at' | 'updated_at'>): Promise<ArticlePreview> {
    console.log('Creating preview:', previewData);
    
    const { data, error } = await supabase
      .from('article_previews')
      .insert({
        video_id: previewData.video_id,
        suggested_title: previewData.suggested_title,
        summary: previewData.summary,
        strategic_value: previewData.strategic_value,
        strategic_fit: previewData.strategic_fit,
        status: previewData.status,
        user_id: previewData.user_id,
        customer_id: previewData.customer_id,
        video_uuid: previewData.video_uuid || null,
        video_duration: previewData.video_duration || null,
        client_feedback: previewData.client_feedback || null,
        approved_at: previewData.approved_at || null,
        moved_to_generation_at: previewData.moved_to_generation_at || null,
        generation_article_id: previewData.generation_article_id || null
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating preview:', error);
      throw error;
    }

    console.log('Preview created successfully:', data);
    return mapDatabaseToPreview(data);
  }

  static determineStrategicFit(strategySettings: any, content: string): string {
    const fits = [];
    
    if (strategySettings?.contentGoal === 'leadGeneration') {
      fits.push('Lead Generation');
    }
    if (strategySettings?.contentGoal === 'seoFocus') {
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
