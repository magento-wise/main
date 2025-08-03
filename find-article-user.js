import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k';

const supabase = createClient(supabaseUrl, supabaseKey);

async function findArticleUser() {
  try {
    console.log('🔍 Searching for article: "The Cyber War Has Already Started – Are You Ready? - Insights and Analysis"');
    
    // First, let's see how many articles exist in total
    const { count: totalArticles } = await supabase
      .from('articles')
      .select('*', { count: 'exact', head: true });

    console.log(`\n📊 Total articles in database: ${totalArticles}`);

    // Search for articles with "Cyber War" in the title
    const { data: articles, error } = await supabase
      .from('articles')
      .select(`
        id,
        title,
        customer_id,
        created_at,
        customers!inner(
          id,
          email,
          user_id
        )
      `)
      .ilike('title', '%Cyber War%')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Database error:', error);
      return;
    }

    console.log(`\n📊 Found ${articles?.length || 0} articles with "Cyber War" in the title:`);
    
    if (articles && articles.length > 0) {
      articles.forEach((article, index) => {
        console.log(`\n--- Article ${index + 1} ---`);
        console.log(`📄 Title: ${article.title}`);
        console.log(`🆔 Article ID: ${article.id}`);
        console.log(`📅 Created: ${article.created_at}`);
        console.log(`👤 Customer ID: ${article.customer_id}`);
        
        if (article.customers) {
          console.log(`📧 Customer Email: ${article.customers.email}`);
          console.log(`🆔 User ID: ${article.customers.user_id}`);
        }
      });
    } else {
      console.log('❌ No articles found with "Cyber War" in the title');
      
      // Let's also search for any articles with "cyber" in the title
      const { data: cyberArticles, error: cyberError } = await supabase
        .from('articles')
        .select(`
          id,
          title,
          customer_id,
          created_at,
          customers!inner(
            id,
            email,
            user_id
          )
        `)
        .ilike('title', '%cyber%')
        .order('created_at', { ascending: false });

      if (cyberError) {
        console.error('❌ Error searching for cyber articles:', cyberError);
        return;
      }

      console.log(`\n🔍 Found ${cyberArticles?.length || 0} articles with "cyber" in the title:`);
      
      if (cyberArticles && cyberArticles.length > 0) {
        cyberArticles.forEach((article, index) => {
          console.log(`\n--- Cyber Article ${index + 1} ---`);
          console.log(`📄 Title: ${article.title}`);
          console.log(`👤 Customer Email: ${article.customers?.email || 'N/A'}`);
        });
      }

      // Let's check article_previews table
      console.log('\n🔍 Searching in article_previews table...');
      
      const { data: previews, error: previewError } = await supabase
        .from('article_previews')
        .select(`
          id,
          suggested_title,
          customer_id,
          created_at,
          customers!inner(
            id,
            email,
            user_id
          )
        `)
        .ilike('suggested_title', '%Cyber War%')
        .order('created_at', { ascending: false });

      if (previewError) {
        console.error('❌ Error searching article_previews:', previewError);
        return;
      }

      console.log(`\n📊 Found ${previews?.length || 0} previews with "Cyber War" in the title:`);
      
      if (previews && previews.length > 0) {
        previews.forEach((preview, index) => {
          console.log(`\n--- Preview ${index + 1} ---`);
          console.log(`📄 Title: ${preview.suggested_title}`);
          console.log(`🆔 Preview ID: ${preview.id}`);
          console.log(`📅 Created: ${preview.created_at}`);
          console.log(`👤 Customer ID: ${preview.customer_id}`);
          
          if (preview.customers) {
            console.log(`📧 Customer Email: ${preview.customers.email}`);
            console.log(`🆔 User ID: ${preview.customers.user_id}`);
          }
        });
      }

      // Let's also search for any previews with "cyber" in the title
      const { data: cyberPreviews, error: cyberPreviewError } = await supabase
        .from('article_previews')
        .select(`
          id,
          suggested_title,
          customer_id,
          created_at,
          customers!inner(
            id,
            email,
            user_id
          )
        `)
        .ilike('suggested_title', '%cyber%')
        .order('created_at', { ascending: false });

      if (cyberPreviewError) {
        console.error('❌ Error searching for cyber previews:', cyberPreviewError);
        return;
      }

      console.log(`\n🔍 Found ${cyberPreviews?.length || 0} previews with "cyber" in the title:`);
      
      if (cyberPreviews && cyberPreviews.length > 0) {
        cyberPreviews.forEach((preview, index) => {
          console.log(`\n--- Cyber Preview ${index + 1} ---`);
          console.log(`📄 Title: ${preview.suggested_title}`);
          console.log(`👤 Customer Email: ${preview.customers?.email || 'N/A'}`);
        });
      }

      // Let's get a sample of recent articles to see what exists
      console.log('\n📋 Recent articles in database:');
      const { data: recentArticles, error: recentError } = await supabase
        .from('articles')
        .select('id, title, created_at')
        .order('created_at', { ascending: false })
        .limit(10);

      if (recentError) {
        console.error('❌ Error fetching recent articles:', recentError);
        return;
      }

      if (recentArticles && recentArticles.length > 0) {
        recentArticles.forEach((article, index) => {
          console.log(`${index + 1}. ${article.title} (${article.created_at})`);
        });
      } else {
        console.log('No articles found in database');
      }
    }

  } catch (error) {
    console.error('❌ Function error:', error);
  }
}

findArticleUser(); 