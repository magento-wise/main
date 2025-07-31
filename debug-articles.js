import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://your-project.supabase.co'; // Replace with your actual URL
const supabaseKey = 'your-anon-key'; // Replace with your actual key

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugArticles() {
  console.log('🔍 Debugging articles in database...');
  
  try {
    // Check all articles
    const { data: allArticles, error: allError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, created_at')
      .order('created_at', { ascending: false });
    
    if (allError) {
      console.error('❌ Error fetching all articles:', allError);
      return;
    }
    
    console.log(`📊 Total articles found: ${allArticles?.length || 0}`);
    
    if (allArticles && allArticles.length > 0) {
      console.log('📋 Sample articles:');
      allArticles.slice(0, 5).forEach(article => {
        console.log(`  - ID: ${article.id}, Title: ${article.title}, Stage: ${article.workflow_stage}, Status: ${article.status}`);
      });
    }
    
    // Check articles by workflow stage
    const stages = ['queued_for_generation', 'awaiting_final_approval', 'generating_full_article'];
    
    for (const stage of stages) {
      const { data: stageArticles, error: stageError } = await supabase
        .from('articles')
        .select('id, title, workflow_stage, status, created_at')
        .eq('workflow_stage', stage);
      
      if (stageError) {
        console.error(`❌ Error fetching ${stage} articles:`, stageError);
      } else {
        console.log(`📊 ${stage} articles: ${stageArticles?.length || 0}`);
        if (stageArticles && stageArticles.length > 0) {
          stageArticles.forEach(article => {
            console.log(`  - ID: ${article.id}, Title: ${article.title}, Status: ${article.status}`);
          });
        }
      }
    }
    
    // Check article previews
    const { data: previews, error: previewsError } = await supabase
      .from('article_previews')
      .select('id, suggested_title, status, created_at')
      .order('created_at', { ascending: false });
    
    if (previewsError) {
      console.error('❌ Error fetching previews:', previewsError);
    } else {
      console.log(`📊 Total previews found: ${previews?.length || 0}`);
      if (previews && previews.length > 0) {
        console.log('📋 Sample previews:');
        previews.slice(0, 5).forEach(preview => {
          console.log(`  - ID: ${preview.id}, Title: ${preview.suggested_title}, Status: ${preview.status}`);
        });
      }
    }
    
  } catch (error) {
    console.error('❌ Debug error:', error);
  }
}

debugArticles(); 