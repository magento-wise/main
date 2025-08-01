
import { supabase } from '@/integrations/supabase/client';

export interface ArticlePreview {
  id?: string;
  user_id: string;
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
  preview_data?: string; // JSON string containing AI-generated preview data
}

export class ArticlePreviewService {
  static async getPreviewsForUser(): Promise<ArticlePreview[]> {
    console.log('🔒 Fetching previews for authenticated user');
    
    // Get current user to verify authentication
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.error('❌ User not authenticated:', userError);
      throw new Error('User not authenticated');
    }
    
    console.log(`👤 Current user: ${user.email} (${user.id})`);
    
    // RLS automatically filters by auth.uid() = user_id, no need to manually filter
    const { data, error } = await supabase
      .from('article_previews')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Error fetching previews:', error);
      throw error;
    }

    // Additional security check - verify all returned data belongs to current user
    const userPreviews = data?.filter(preview => preview.user_id === user.id) || [];
    const otherUserPreviews = data?.filter(preview => preview.user_id !== user.id) || [];
    
    if (otherUserPreviews.length > 0) {
      console.error('🚨 SECURITY ISSUE: Found previews from other users:', otherUserPreviews);
      console.error('This indicates an RLS policy issue. Only returning user previews.');
    }
    
    console.log(`✅ Fetched ${userPreviews.length} previews for user ${user.email}`);
    console.log(`📊 Total previews in system: ${data?.length || 0}`);
    console.log(`🔒 User previews: ${userPreviews.length}`);
    console.log(`⚠️ Other user previews (should be 0): ${otherUserPreviews.length}`);
    
    return userPreviews as ArticlePreview[];
  }

  static async updatePreviewStatus(
    previewId: string, 
    status: 'approved' | 'rejected',
    feedback?: string
  ): Promise<void> {
    console.log(`🔒 Updating preview status for preview ${previewId}`);
    
    // Get current user to verify ownership
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.error('❌ User not authenticated:', userError);
      throw new Error('User not authenticated');
    }
    
    // First verify the preview belongs to the current user
    const { data: preview, error: previewError } = await supabase
      .from('article_previews')
      .select('user_id')
      .eq('id', previewId)
      .single();
    
    if (previewError || !preview) {
      console.error('❌ Preview not found:', previewError);
      throw new Error('Preview not found');
    }
    
    if (preview.user_id !== user.id) {
      console.error('🚨 SECURITY ISSUE: User trying to update preview that does not belong to them');
      throw new Error('Access denied: Preview does not belong to current user');
    }
    
    const updateData: any = { 
      status,
      updated_at: new Date().toISOString(),
      ...(feedback && { client_feedback: feedback }),
      ...(status === 'approved' && { approved_at: new Date().toISOString() })
    };

    const { error } = await supabase
      .from('article_previews')
      .update(updateData)
      .eq('id', previewId)
      .eq('user_id', user.id); // Additional security check

    if (error) {
      console.error('❌ Error updating preview status:', error);
      throw error;
    }

    console.log('✅ Preview status updated successfully');
  }

  static async createPreview(previewData: Omit<ArticlePreview, 'id' | 'created_at' | 'updated_at'>): Promise<ArticlePreview> {
    console.log('🔒 Creating preview for authenticated user');
    
    // Get current user to ensure proper user_id
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.error('❌ User not authenticated:', userError);
      throw new Error('User not authenticated');
    }
    
    // Ensure the preview is created with the current user's ID
    const previewDataWithUser = {
      ...previewData,
      user_id: user.id, // Explicitly set user_id to current user
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    console.log(`👤 Creating preview for user: ${user.email} (${user.id})`);
    
    const { data, error } = await supabase
      .from('article_previews')
      .insert(previewDataWithUser)
      .select()
      .single();

    if (error) {
      console.error('❌ Error creating preview:', error);
      throw error;
    }

    console.log('✅ Preview created successfully:', data);
    return data as ArticlePreview;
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
