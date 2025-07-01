
export async function addProgressEvent(
  articleId: string,
  customerId: string,
  eventType: string,
  progressPercentage: number,
  supabase: any,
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

    // Only try to insert if we have a real article ID (not a temporary UUID)
    // Skip progress events for temporary IDs to avoid foreign key constraint errors
    if (articleId && !articleId.includes('temp-') && articleId.length === 36) {
      // Check if article exists before inserting progress event
      const { data: articleExists } = await supabase
        .from('articles')
        .select('id')
        .eq('id', articleId)
        .single();
      
      if (articleExists) {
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
      } else {
        console.log(`Skipping progress event for non-existent article: ${articleId}`);
      }
    } else {
      console.log(`Skipping progress event for temporary/invalid article ID: ${articleId}`);
    }
  } catch (error) {
    console.error('Failed to add progress event:', error);
  }
}
