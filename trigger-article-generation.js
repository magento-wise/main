// Trigger article generation for yacov@ygl.co.il's articles
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL || 'https://kwouztrxlpqynyzsxutq.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseServiceKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY environment variable is required');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function triggerArticleGeneration() {
  try {
    console.log('🚀 Starting article generation trigger for yacov@ygl.co.il...');

    // Get yacov's user ID
    const { data: user, error: userError } = await supabase
      .from('auth.users')
      .select('id')
      .eq('email', 'yacov@ygl.co.il')
      .single();

    if (userError || !user) {
      console.error('❌ Could not find user yacov@ygl.co.il:', userError);
      return;
    }

    console.log('✅ Found user:', user.id);

    // Get yacov's customer ID
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (customerError || !customer) {
      console.error('❌ Could not find customer for yacov@ygl.co.il:', customerError);
      return;
    }

    console.log('✅ Found customer:', customer.id);

    // Get articles queued for generation
    const { data: queuedArticles, error: articlesError } = await supabase
      .from('articles')
      .select('id, title, workflow_stage, status')
      .eq('customer_id', customer.id)
      .eq('workflow_stage', 'queued_for_generation')
      .eq('status', 'pending');

    if (articlesError) {
      console.error('❌ Error fetching queued articles:', articlesError);
      return;
    }

    console.log(`📋 Found ${queuedArticles?.length || 0} articles queued for generation`);

    if (!queuedArticles || queuedArticles.length === 0) {
      console.log('✅ No articles need generation');
      return;
    }

    // Trigger generation for each article
    for (const article of queuedArticles) {
      console.log(`🔄 Triggering generation for article: ${article.title} (${article.id})`);
      
      try {
        // Call the process-queued-articles edge function
        const { data: result, error: invokeError } = await supabase.functions.invoke('process-queued-articles', {
          body: {
            manual: true,
            trigger: 'manual_trigger',
            user_id: user.id,
            customer_id: customer.id
          }
        });

        if (invokeError) {
          console.error(`❌ Error invoking generation for ${article.id}:`, invokeError);
        } else {
          console.log(`✅ Successfully triggered generation for ${article.id}`);
        }

        // Small delay between articles
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (error) {
        console.error(`❌ Error processing article ${article.id}:`, error);
      }
    }

    console.log('✅ Article generation trigger completed');

  } catch (error) {
    console.error('❌ Error in triggerArticleGeneration:', error);
  }
}

// Run the function
triggerArticleGeneration(); 