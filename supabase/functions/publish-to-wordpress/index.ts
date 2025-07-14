import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  console.log('🚀 WordPress Publishing Function Called')
  console.log('Request method:', req.method)
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log('✅ CORS preflight handled')
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🔧 Initializing Supabase client...')
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    console.log('📥 Parsing request body...')
    const requestBody = await req.json()
    console.log('Request body:', requestBody)
    
    const { articleId } = requestBody

    if (!articleId) {
      console.error('❌ Missing Article ID')
      throw new Error('Article ID is required')
    }

    console.log('📄 Article ID:', articleId)

    // Get article data
    console.log('🔍 Fetching article data...')
    const { data: article, error: articleError } = await supabaseClient
      .from('articles')
      .select('*')
      .eq('id', articleId)
      .single()

    if (articleError) {
      console.error('❌ Article fetch error:', articleError)
      throw new Error(`Article fetch failed: ${articleError.message}`)
    }

    if (!article) {
      console.error('❌ Article not found for ID:', articleId)
      throw new Error('Article not found')
    }

    console.log('✅ Article found:', article.title)
    console.log('Article customer_id:', article.customer_id)

    // Get customer's WordPress credentials
    console.log('🔍 Fetching customer WordPress credentials...')
    const { data: customer, error: customerError } = await supabaseClient
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password, wordpress_default_category')
      .eq('id', article.customer_id)
      .single()

    if (customerError) {
      console.error('❌ Customer fetch error:', customerError)
      throw new Error(`Customer fetch failed: ${customerError.message}`)
    }

    if (!customer) {
      console.error('❌ Customer not found for ID:', article.customer_id)
      throw new Error('Customer not found')
    }

    console.log('✅ Customer found')
    console.log('WordPress URL:', customer.wordpress_url)
    console.log('WordPress Username:', customer.wordpress_username)
    console.log('Has Password:', !!customer.wordpress_password)

    if (!customer.wordpress_url || !customer.wordpress_username || !customer.wordpress_password) {
      console.error('❌ Missing WordPress credentials:', {
        hasUrl: !!customer.wordpress_url,
        hasUsername: !!customer.wordpress_username,
        hasPassword: !!customer.wordpress_password
      })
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
    console.log('🔐 Preparing WordPress authentication...')
    const auth = btoa(`${customer.wordpress_username}:${customer.wordpress_password}`)
    const wpApiUrl = `${customer.wordpress_url.replace(/\/$/, '')}/wp-json/wp/v2/posts`

    console.log('🌐 WordPress API URL:', wpApiUrl)
    console.log('📤 Post data:', JSON.stringify(postData, null, 2))

    console.log('📡 Making WordPress API request...')
    const response = await fetch(wpApiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
        'User-Agent': 'AuthorityRank-App/1.0',
        'Accept': 'application/json'
      },
      body: JSON.stringify(postData)
    })

    console.log('📥 WordPress API Response Status:', response.status)
    console.log('📥 WordPress API Response Headers:', Object.fromEntries(response.headers))

    if (!response.ok) {
      console.error('❌ WordPress API Error Response Status:', response.status)
      let errorData;
      try {
        errorData = await response.json()
        console.error('❌ WordPress API Error Details:', errorData)
      } catch (parseError) {
        console.error('❌ Failed to parse error response, getting text...')
        errorData = { message: await response.text() }
        console.error('❌ WordPress API Error Text:', errorData.message)
      }
      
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
    console.error('💥 PUBLISHING ERROR:', error)
    console.error('💥 Error message:', error.message)
    console.error('💥 Error stack:', error.stack)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Publishing failed',
        details: error.stack || 'No stack trace available'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})