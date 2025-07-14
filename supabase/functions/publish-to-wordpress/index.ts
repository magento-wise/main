import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    const { articleId } = await req.json()

    if (!articleId) {
      throw new Error('Article ID is required')
    }

    // Get article data
    const { data: article, error: articleError } = await supabaseClient
      .from('articles')
      .select('*')
      .eq('id', articleId)
      .single()

    if (articleError || !article) {
      throw new Error('Article not found')
    }

    // Get customer's WordPress credentials
    const { data: customer, error: customerError } = await supabaseClient
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password, wordpress_default_category')
      .eq('id', article.customer_id)
      .single()

    if (customerError || !customer) {
      throw new Error('Customer not found')
    }

    if (!customer.wordpress_url || !customer.wordpress_username || !customer.wordpress_password) {
      throw new Error('WordPress credentials not configured')
    }

    // Get article banner if exists
    const { data: banner } = await supabaseClient
      .from('article_banners')
      .select('banner_url')
      .eq('article_id', articleId)
      .single()

    // Prepare WordPress post data
    const postData = {
      title: article.title,
      content: article.content || '',
      status: 'publish',
      excerpt: article.excerpt || undefined,
      categories: customer.wordpress_default_category ? [parseInt(customer.wordpress_default_category)] : undefined
    }

    // Apply custom publishing settings if they exist
    if (article.wordpress_settings) {
      const settings = article.wordpress_settings as any
      if (settings.category) postData.categories = [settings.category]
      if (settings.excerpt) postData.excerpt = settings.excerpt
      if (settings.status) postData.status = settings.status
    }

    // Create WordPress API request
    const auth = btoa(`${customer.wordpress_username}:${customer.wordpress_password}`)
    const wpApiUrl = `${customer.wordpress_url.replace(/\/$/, '')}/wp-json/wp/v2/posts`

    console.log('Publishing to WordPress:', wpApiUrl)

    const response = await fetch(wpApiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
        'User-Agent': 'AuthorityRank-App/1.0'
      },
      body: JSON.stringify(postData)
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(`WordPress API error (${response.status}): ${errorData.message || response.statusText}`)
    }

    const wpPost = await response.json()

    // Update article in database
    const { error: updateError } = await supabaseClient
      .from('articles')
      .update({
        status: 'published',
        published_at: new Date().toISOString(),
        wordpress_post_id: wpPost.id,
        wordpress_url: wpPost.link,
        workflow_stage: 'published'
      })
      .eq('id', articleId)

    if (updateError) {
      console.error('Failed to update article status:', updateError)
      // Don't throw here as the post was successfully created
    }

    // Update publishing queue
    await supabaseClient
      .from('publishing_queue')
      .update({
        status: 'published',
        published_at: new Date().toISOString(),
        wordpress_post_id: wpPost.id
      })
      .eq('article_id', articleId)

    console.log('Article published successfully:', wpPost.link)

    return new Response(
      JSON.stringify({
        success: true,
        postId: wpPost.id,
        postUrl: wpPost.link,
        message: 'Article published successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Publishing error:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Publishing failed'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})