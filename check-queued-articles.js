// Check how many articles are queued for generation
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = "https://kwouztxlpqynyzxutq.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function checkQueuedArticles() {
  console.log('🔍 Checking Articles in Generation Queue...\n');
  
  try {
    // Check articles in queued_for_generation stage
    const { data: queuedArticles, error: queueError } = await supabase
      .from('articles')
      .select('id, user_id, title, workflow_stage, status, created_at, queued_for_generation_at')
      .eq('workflow_stage', 'queued_for_generation')
      .order('created_at', { ascending: false });
    
    if (queueError) {
      console.error('❌ Error fetching queued articles:', queueError);
      return;
    }
    
    console.log(`📊 TOTAL ARTICLES IN QUEUE: ${queuedArticles?.length || 0}`);
    
    if (queuedArticles && queuedArticles.length > 0) {
      console.log('\n📋 QUEUED ARTICLES:');
      console.log('='.repeat(80));
      
      queuedArticles.forEach((article, index) => {
        console.log(`${index + 1}. ${article.title}`);
        console.log(`   ID: ${article.id}`);
        console.log(`   Status: ${article.status}`);
        console.log(`   Created: ${new Date(article.created_at).toLocaleString()}`);
        console.log(`   Queued: ${article.queued_for_generation_at ? new Date(article.queued_for_generation_at).toLocaleString() : 'Not set'}`);
        console.log('');
      });
      
      // Group by status
      const statusCounts = queuedArticles.reduce((acc, article) => {
        acc[article.status] = (acc[article.status] || 0) + 1;
        return acc;
      }, {});
      
      console.log('📊 STATUS BREAKDOWN:');
      Object.entries(statusCounts).forEach(([status, count]) => {
        console.log(`   ${status}: ${count} articles`);
      });
      
      // Check how old the oldest queued article is
      const oldestArticle = queuedArticles[queuedArticles.length - 1];
      const oldestDate = new Date(oldestArticle.created_at);
      const now = new Date();
      const hoursOld = Math.floor((now - oldestDate) / (1000 * 60 * 60));
      
      console.log(`\n⏰ OLDEST QUEUED ARTICLE: ${hoursOld} hours old`);
      
    } else {
      console.log('✅ No articles currently in generation queue');
    }
    
    // Also check articles in generating_content stage
    const { data: generatingArticles, error: generatingError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status, created_at')
      .eq('workflow_stage', 'generating_content')
      .order('created_at', { ascending: false });
    
    if (!generatingError && generatingArticles && generatingArticles.length > 0) {
      console.log(`\n🔄 ARTICLES CURRENTLY GENERATING: ${generatingArticles.length}`);
      generatingArticles.forEach((article, index) => {
        console.log(`${index + 1}. ${article.title} (${article.status})`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error checking queued articles:', error);
  }
}

checkQueuedArticles();