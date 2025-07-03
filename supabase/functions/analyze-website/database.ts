
import { SupabaseClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0'

export async function saveSeoKeywords(supabase: SupabaseClient, customerId: string, keywords: string[]) {
  console.log('Saving SEO keywords:', keywords);
  
  try {
    // Filter out null, undefined, empty strings, and non-string values
    const validKeywords = keywords
      .filter(keyword => keyword && typeof keyword === 'string' && keyword.trim().length > 0)
      .map(keyword => keyword.trim())
      .filter(keyword => keyword.length > 0); // Double check after trimming
    
    console.log('Valid keywords after filtering:', validKeywords);
    
    if (validKeywords.length === 0) {
      console.log('No valid keywords to save');
      return;
    }

    // First, delete existing keywords for this customer
    const { error: deleteError } = await supabase
      .from('seo_keywords')
      .delete()
      .eq('customer_id', customerId);

    if (deleteError) {
      console.error('Error deleting existing keywords:', deleteError);
      throw deleteError;
    }

    // Prepare keyword objects for insertion using correct column names
    const keywordObjects = validKeywords.map((keyword, index) => ({
      customer_id: customerId,
      keyword_text: keyword,
      is_primary: index < 3, // Mark first 3 as primary
      search_intent: 'informational',
      estimated_difficulty: 'medium',
      keyword_type: index < 3 ? 'primary' : 'secondary',
      priority_order: index
    }));

    console.log('Inserting keyword objects:', keywordObjects);

    // Insert new keywords
    const { error: insertError } = await supabase
      .from('seo_keywords')
      .insert(keywordObjects);

    if (insertError) {
      console.error('Error saving SEO keywords:', insertError);
      throw insertError;
    }

    console.log(`Successfully saved ${validKeywords.length} SEO keywords`);
  } catch (error) {
    console.error('Error in saveSeoKeywords:', error);
    throw error;
  }
}
