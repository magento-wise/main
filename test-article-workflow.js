// Test script to check article workflow state
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || 'your-service-role-key';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkArticleWorkflow() {
  try {
    console.log('🔍 Checking article workflow state...\n');

    // Check all articles in the system
    const { data: allArticles, error: articlesError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, created_at, article_preview_id')
      .order('created_at', { ascending: false });

    if (articlesError) {
      console.error('❌ Error fetching articles:', articlesError);
      return;
    }

    console.log(`📊 Total articles in system: ${allArticles?.length || 0}\n`);

    // Group articles by workflow stage
    const articlesByStage = {};
    allArticles?.forEach(article => {
      const stage = article.workflow_stage || 'unknown';
      if (!articlesByStage[stage]) {
        articlesByStage[stage] = [];
      }
      articlesByStage[stage].push(article);
    });

    // Display articles by stage
    Object.entries(articlesByStage).forEach(([stage, articles]) => {
      console.log(`📋 ${stage}: ${articles.length} articles`);
      articles.forEach(article => {
        console.log(`  - ${article.title} (ID: ${article.id}, Status: ${article.status})`);
      });
      console.log('');
    });

    // Check approved previews
    const { data: approvedPreviews, error: previewsError } = await supabase
      .from('article_previews')
      .select('id, suggested_title, status, article_id, created_at')
      .eq('status', 'approved');

    if (previewsError) {
      console.error('❌ Error fetching approved previews:', previewsError);
      return;
    }

    console.log(`📋 Approved previews: ${approvedPreviews?.length || 0}`);
    approvedPreviews?.forEach(preview => {
      console.log(`  - ${preview.suggested_title} (ID: ${preview.id}, Article ID: ${preview.article_id || 'None'})`);
    });
    console.log('');

    // Check if there are approved previews without articles
    const previewsWithoutArticles = approvedPreviews?.filter(p => !p.article_id) || [];
    console.log(`⚠️ Approved previews without articles: ${previewsWithoutArticles.length}`);
    previewsWithoutArticles.forEach(preview => {
      console.log(`  - ${preview.suggested_title} (ID: ${preview.id})`);
    });
    console.log('');

    // Check queued for generation articles
    const queuedArticles = articlesByStage['queued_for_generation'] || [];
    console.log(`⏳ Articles in queued_for_generation: ${queuedArticles.length}`);
    queuedArticles.forEach(article => {
      console.log(`  - ${article.title} (ID: ${article.id}, Status: ${article.status})`);
    });
    console.log('');

    // Check awaiting final approval articles
    const awaitingApprovalArticles = articlesByStage['awaiting_final_approval'] || [];
    console.log(`✅ Articles in awaiting_final_approval: ${awaitingApprovalArticles.length}`);
    awaitingApprovalArticles.forEach(article => {
      console.log(`  - ${article.title} (ID: ${article.id}, Status: ${article.status})`);
    });
    console.log('');

    // Summary
    console.log('📈 SUMMARY:');
    console.log(`- Total articles: ${allArticles?.length || 0}`);
    console.log(`- Approved previews: ${approvedPreviews?.length || 0}`);
    console.log(`- Preview without articles: ${previewsWithoutArticles.length}`);
    console.log(`- Queued for generation: ${queuedArticles.length}`);
    console.log(`- Awaiting final approval: ${awaitingApprovalArticles.length}`);

    if (queuedArticles.length > 0) {
      console.log('\n🔧 RECOMMENDATION:');
      console.log('Articles are stuck in queued_for_generation. The cron job should process them.');
      console.log('You can manually trigger the process-queued-articles function.');
    }

    if (previewsWithoutArticles.length > 0) {
      console.log('\n🔧 RECOMMENDATION:');
      console.log('Approved previews exist without articles. Use the "Trigger Generation" button.');
    }

  } catch (error) {
    console.error('❌ Error checking workflow:', error);
  }
}

checkArticleWorkflow(); 