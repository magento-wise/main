import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export class CleanApprovalService {
  private static processingSet = new Set<string>();

  static async approveAndGenerate(previewId: string) {
    if (this.processingSet.has(previewId)) {
      return { success: false, message: 'Already processing' };
    }

    this.processingSet.add(previewId);

    try {
      console.log('🚀 CleanApprovalService: Starting approval for preview:', previewId);

      // Create article using database function
      const { data: result, error } = await supabase.rpc(
        'approve_and_generate_article',
        { preview_id: previewId }
      );

      if (error || !result?.success) {
        console.error('❌ Database function failed:', error || result?.error);
        throw new Error(result?.error || error?.message || 'Failed to create article');
      }

      console.log('✅ Article created successfully:', result.article_id);

      // Generate content using Claude AI
      console.log('🎨 Generating content with Claude AI...');
      
      const { data: generationResult, error: genError } = await supabase.functions.invoke(
        'generate-full-article-clean',
        { body: { article_id: result.article_id } }
      );

      if (genError || !generationResult?.success) {
        console.error('❌ Content generation failed:', genError || generationResult?.error);
        throw new Error(generationResult?.error || genError?.message || 'Failed to generate content');
      }

      console.log('✅ Content generated successfully');

      toast.success('Article Generated! 🎉', {
        description: "Moved to 'Awaiting Final Approval' stage",
      });

      return {
        success: true,
        article_id: result.article_id,
        message: 'Success'
      };

    } catch (error: any) {
      console.error('❌ CleanApprovalService error:', error);
      
      toast.error('Generation Failed', {
        description: error.message || 'An unexpected error occurred',
      });

      return { success: false, message: error.message || 'Unknown error' };
    } finally {
      this.processingSet.delete(previewId);
    }
  }

  static isProcessing(previewId: string): boolean {
    return this.processingSet.has(previewId);
  }

  static async bulkApproveAndGenerate(previewIds: string[]) {
    const results = [];
    
    for (const previewId of previewIds) {
      const result = await this.approveAndGenerate(previewId);
      results.push({ previewId, ...result });
      
      // Small delay to prevent overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    const successCount = results.filter(r => r.success).length;
    const totalCount = results.length;
    
    if (successCount === totalCount) {
      toast.success(`All ${totalCount} articles generated successfully! 🎉`);
    } else {
      toast.error(`${successCount}/${totalCount} articles generated successfully`);
    }
    
    return results;
  }
}