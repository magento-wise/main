import { supabase } from '@/integrations/supabase/client';
import { ArticlePreviewService } from '@/services/ArticlePreviewService';

export async function processQueuedArticles(): Promise<void> {
  try {
    console.log('Processing queued articles...');

    // Get all articles that are queued for generation but have no content
    const { data: queuedArticles, error } = await supabase
      .from('articles')
      .select('id, preview_id, customer_id')
      .eq('workflow_stage', 'queued_for_generation')
      .is('content', null);

    if (error) {
      console.error('Error fetching queued articles:', error);
      return;
    }

    if (!queuedArticles || queuedArticles.length === 0) {
      console.log('No queued articles found');
      return;
    }

    console.log(`Found ${queuedArticles.length} queued articles to process`);

    for (const article of queuedArticles) {
      if (!article.preview_id) {
        console.warn(`Article ${article.id} has no preview_id, skipping`);
        continue;
      }

      try {
        // Get the preview data
        const { data: preview, error: previewError } = await supabase
          .from('article_previews')
          .select('*')
          .eq('id', article.preview_id)
          .single();

        if (previewError || !preview) {
          console.error(`Error fetching preview ${article.preview_id}:`, previewError);
          continue;
        }

        // Trigger article generation
        await ArticlePreviewService.triggerArticleGeneration(article.id, preview);
        console.log(`Successfully processed article ${article.id}`);

        // Add a small delay to avoid overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`Error processing article ${article.id}:`, error);
      }
    }

    console.log('Finished processing queued articles');
  } catch (error) {
    console.error('Error in processQueuedArticles:', error);
  }
}