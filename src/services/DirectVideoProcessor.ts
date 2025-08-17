import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export class DirectVideoProcessor {
  private static processingSet = new Set<string>();

  static async processStuckVideos(userId: string) {
    if (this.processingSet.has('bulk-process')) {
      return { success: false, message: 'Already processing videos' };
    }

    this.processingSet.add('bulk-process');

    try {
      console.log('🚀 DirectVideoProcessor: Starting bulk processing for user:', userId);

      // Get customer ID for the user
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('id, strategy_settings')
        .eq('user_id', userId)
        .single();

      if (customerError || !customer) {
        throw new Error('Customer not found');
      }

      console.log('✅ Found customer:', customer.id);

      // Get all pending videos for this organization (using organization_id)
      const { data: pendingVideos, error: videosError } = await (supabase as any)
        .from('youtube_org_videos')
        .select('*')
        .eq('organization_id', customer.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(20); // Process 20 at a time

      if (videosError) {
        throw new Error(`Failed to fetch pending videos: ${videosError.message}`);
      }

      console.log(`📊 Found ${pendingVideos?.length || 0} pending videos to process`);

      if (!pendingVideos || pendingVideos.length === 0) {
        return { success: true, message: 'No pending videos found', processed: 0 };
      }

      let processedCount = 0;
      const errors: string[] = [];

      // Process each video
      for (const video of pendingVideos) {
        try {
          console.log(`🔍 Processing video: ${video.video_id}`);
          
          // Generate article preview
          const preview = await this.generateArticlePreview(video, customer);
          
          // Insert into article_previews
          const { error: insertError } = await supabase
            .from('article_previews')
            .insert(preview);

          if (insertError) {
            throw new Error(`Failed to insert preview: ${insertError.message}`);
          }

          // Update video status to processed
          const { error: updateError } = await (supabase as any)
            .from('youtube_org_videos')
            .update({
              status: 'completed',
              last_processed_at: new Date().toISOString(),
              last_error_message: null
            })
            .eq('id', video.id);

          if (updateError) {
            console.error(`⚠️ Error updating video status: ${updateError.message}`);
          }

          console.log(`✅ Successfully processed video: ${video.video_id}`);
          processedCount++;

          // Small delay to prevent overwhelming the system
          await new Promise(resolve => setTimeout(resolve, 1000));

        } catch (error: any) {
          console.error(`❌ Error processing video ${video.video_id}:`, error);
          errors.push(`Video ${video.video_id}: ${error.message}`);
          
          // Update video with error status
          await (supabase as any)
            .from('youtube_org_videos')
            .update({
              status: 'error',
              last_error_message: error.message,
              last_processed_at: new Date().toISOString()
            })
            .eq('id', video.id);
        }
      }

      console.log(`🎉 DirectVideoProcessor completed. Processed ${processedCount} videos`);

      const message = `Successfully processed ${processedCount} videos${errors.length > 0 ? ` (${errors.length} errors)` : ''}`;
      
      if (processedCount > 0) {
        toast.success('Emergency Processing Complete! 🎉', {
          description: message
        });
      }

      if (errors.length > 0) {
        toast.error('Some videos failed to process', {
          description: `${errors.length} videos had errors. Check console for details.`
        });
      }

      return {
        success: true,
        processed: processedCount,
        errors: errors,
        message: message
      };

    } catch (error: any) {
      console.error('❌ DirectVideoProcessor error:', error);
      
      toast.error('Emergency Processing Failed', {
        description: error.message || 'An unexpected error occurred'
      });

      return { success: false, message: error.message || 'Unknown error' };
    } finally {
      this.processingSet.delete('bulk-process');
    }
  }

  private static async generateArticlePreview(video: any, customer: any) {
    // Extract video metadata
    const title = video.metadata?.title || video.title || 'Untitled Video';
    const description = video.metadata?.description || video.description || '';
    const channelName = video.metadata?.channelTitle || 'Unknown Channel';

    // Generate preview data using video metadata
    const suggestedTitle = this.generateSuggestedTitle(title, channelName);
    const summary = this.generateSummary(description);
    const strategicValue = this.assessStrategicValue(video.metadata?.viewCount || 0, video.metadata?.publishedAt || video.created_at);

    return {
      id: crypto.randomUUID(),
      video_id: video.video_id,
      channel_name: channelName,
      video_title: title,
      video_url: `https://youtube.com/watch?v=${video.video_id}`,
      suggested_title: suggestedTitle,
      summary: summary,
      strategic_fit: 'Content Creation',
      strategic_value: strategicValue,
      status: 'pending',
      user_id: customer.user_id,
      customer_id: customer.id,
      created_at: new Date().toISOString()
    };
  }

  private static generateSuggestedTitle(originalTitle: string, channelName: string): string {
    // Simple title generation logic
    const cleanTitle = originalTitle.replace(/[^\w\s-]/g, '').trim();
    return `Complete Guide: ${cleanTitle} - Insights from ${channelName}`;
  }

  private static generateSummary(description: string): string {
    if (!description) {
      return 'Comprehensive analysis and insights from the original video content.';
    }

    // Take first 200 characters and add ellipsis if longer
    const cleanDescription = description.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
    return cleanDescription.length > 200 
      ? cleanDescription.substring(0, 200) + '...'
      : cleanDescription;
  }

  private static assessStrategicValue(viewCount: number, publishedAt: string): string {
    const daysSincePublished = Math.floor((Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24));
    
    if (viewCount > 100000 && daysSincePublished < 7) {
      return 'Very High - Trending content with high engagement';
    } else if (viewCount > 50000) {
      return 'High - Popular content with good engagement';
    } else if (viewCount > 10000) {
      return 'Medium - Decent engagement potential';
    } else {
      return 'Low - Limited engagement potential';
    }
  }

  static async getProcessingStats(userId: string) {
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (!customer) return { pending: 0, processed: 0, error: 0 };

      const { data: stats } = await (supabase as any)
        .from('youtube_org_videos')
        .select('status')
        .eq('organization_id', customer.id);

      if (!stats) return { pending: 0, processed: 0, error: 0 };

      return {
        pending: stats.filter((s: any) => s.status === 'pending').length,
        processed: stats.filter((s: any) => s.status === 'completed').length,
        error: stats.filter((s: any) => s.status === 'error').length
      };
    } catch (error) {
      console.error('Error getting processing stats:', error);
      return { pending: 0, processed: 0, error: 0 };
    }
  }
}
