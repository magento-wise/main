
import { SeoKeyword } from './types.ts';

// Save SEO keywords to database
export async function saveSeoKeywords(supabaseClient: any, customerId: string, seoKeywords: SeoKeyword[]): Promise<void> {
  try {
    // Delete existing keywords for this customer
    await supabaseClient
      .from('seo_keywords')
      .delete()
      .eq('customer_id', customerId);

    // Insert new keywords
    const keywordsToInsert = seoKeywords.map((keyword, index) => ({
      customer_id: customerId,
      keyword_text: keyword.keyword,
      is_primary: keyword.type === 'primary' || keyword.priority === 'high',
      priority_order: index,
      search_intent: keyword.search_intent || 'informational',
      estimated_difficulty: keyword.estimated_difficulty || 'medium',
      keyword_type: keyword.type || 'secondary'
    }));

    const { error } = await supabaseClient
      .from('seo_keywords')
      .insert(keywordsToInsert);

    if (error) {
      console.error('Error saving SEO keywords:', error);
      throw error;
    } else {
      console.log('✅ SEO keywords saved successfully');
    }
  } catch (error) {
    console.error('Error in saveSeoKeywords:', error);
    throw error;
  }
}
