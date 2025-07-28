import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface PublishingRequest {
  articleId: string;
  userId: string;
}

interface PublishingResult {
  success: boolean;
  wordpressPostId?: number;
  error?: string;
  status?: string;
}

interface WordPressIntegration {
  id: string;
  user_id: string;
  wp_url: string;
  wp_username: string;
  wp_password: string;
  status: 'active' | 'auth_error' | 'inactive';
  created_at: string;
  updated_at: string;
}

interface Article {
  id: string;
  title: string;
  content: string;
  featured_image_url?: string | null;
  status: string;
  wordpress_post_id?: number | null;
  customer_id: string;
  created_at: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Parse request body
    const { articleId, userId }: PublishingRequest = await req.json()

    if (!articleId || !userId) {
      throw new Error('Missing required parameters: articleId and userId')
    }

    console.log(`🚀 Starting WordPress publishing for article ${articleId} by user ${userId}`)

    // Check rate limiting (3 attempts per minute per user)
    const rateLimitKey = `publish_rate_limit:${userId}`
    const { data: rateLimitData } = await supabase
      .from('publishing_logs')
      .select('created_at')
      .eq('user_id', userId)
      .gte('created_at', new Date(Date.now() - 60000).toISOString()) // Last minute
      .order('created_at', { ascending: false })
      .limit(3)

    if (rateLimitData && rateLimitData.length >= 3) {
      throw new Error('Rate limit exceeded: Maximum 3 publishing attempts per minute')
    }

    // 1. Fetch article data
    const { data: article, error: articleError } = await supabase
      .from('articles')
      .select('*')
      .eq('id', articleId)
      .single()

    if (articleError || !article) {
      throw new Error('Article not found')
    }

    console.log(`📄 Article data fetched: ${article.title}`)

    // 2. Fetch WordPress integration from customers table
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('wordpress_url, wordpress_username, wordpress_password, automation_status')
      .eq('user_id', userId)
      .single()

    if (customerError || !customer) {
      throw new Error('WordPress integration not found. Please configure your WordPress connection.')
    }

    if (!customer.wordpress_url || !customer.wordpress_username || !customer.wordpress_password) {
      throw new Error('WordPress credentials not configured. Please set up your WordPress connection.')
    }

    // Create WordPress integration object from customer data
    const wpIntegration = {
      id: 'customer-integration',
      user_id: userId,
      wp_url: customer.wordpress_url,
      wp_username: customer.wordpress_username,
      wp_password: customer.wordpress_password,
      status: (customer.automation_status === 'active' ? 'active' : 'inactive') as 'active' | 'auth_error' | 'inactive',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    console.log(`🔗 WordPress integration found: ${wpIntegration.wp_url}`)

    // 3. Publish to WordPress
    const wpResult = await publishToWordPress(article, wpIntegration)

    if (wpResult.success) {
      // 4. Update article status in database
      const { error: updateError } = await supabase
        .from('articles')
        .update({
          status: 'published',
          wordpress_post_id: wpResult.wordpressPostId,
          published_at: new Date().toISOString(),
          workflow_stage: 'published'
        })
        .eq('id', articleId)

      if (updateError) {
        console.error('❌ Error updating article status:', updateError)
        throw new Error('Failed to update article status')
      }

      // 5. Log successful publishing
      await logPublishingActivity(supabase, {
        user_id: userId,
        article_id: articleId,
        action: 'publish_success',
        wordpress_post_id: wpResult.wordpressPostId,
        details: `Published to WordPress with post ID: ${wpResult.wordpressPostId}`
      })

      console.log(`✅ Article ${articleId} published successfully to WordPress`)

      return new Response(
        JSON.stringify({
          success: true,
          wordpressPostId: wpResult.wordpressPostId,
          status: 'published'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      )

    } else {
      // Handle WordPress API errors
      if (wpResult.status === 401) {
        // Update WordPress integration status to auth_error
        await supabase
          .from('wordpress_integrations')
          .update({ status: 'auth_error' })
          .eq('user_id', userId)

        await logPublishingActivity(supabase, {
          user_id: userId,
          article_id: articleId,
          action: 'publish_auth_error',
          details: 'WordPress authentication failed - credentials updated'
        })

        throw new Error('WordPress authentication failed - please check your credentials')
      }

      await logPublishingActivity(supabase, {
        user_id: userId,
        article_id: articleId,
        action: 'publish_failed',
        details: wpResult.error || 'WordPress publishing failed'
      })

      throw new Error(wpResult.error || 'WordPress publishing failed')
    }

  } catch (error) {
    console.error('❌ Publishing error:', error)

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Unknown publishing error'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  }
})

async function publishToWordPress(article: Article, wpIntegration: WordPressIntegration): Promise<PublishingResult> {
  try {
    console.log(`🌐 Publishing to WordPress: ${wpIntegration.wp_url}`)

    // Prepare authentication
    const auth = btoa(`${wpIntegration.wp_username}:${wpIntegration.wp_password}`)
    const wpApiUrl = `${wpIntegration.wp_url.replace(/\/$/, '')}/wp-json/wp/v2/posts`

    // Prepare post data
    const postData = {
      title: article.title,
      content: article.content || '',
      status: 'publish'
    }

    console.log(`📤 Sending post data to WordPress:`, postData)

    // Make WordPress API request
    const response = await fetch(wpApiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(postData)
    })

    if (!response.ok) {
      const errorData = await response.text()
      console.error(`❌ WordPress API error: ${response.status} - ${errorData}`)
      
      return {
        success: false,
        status: response.status,
        error: `WordPress API error: ${response.status} - ${errorData}`
      }
    }

    const result = await response.json()
    console.log(`✅ WordPress API response:`, result)

    return {
      success: true,
      wordpressPostId: result.id,
      status: 'published'
    }

  } catch (error) {
    console.error('❌ WordPress publishing error:', error)
    return {
      success: false,
      error: error.message || 'WordPress publishing failed'
    }
  }
}

async function logPublishingActivity(supabase: any, logData: {
  user_id: string;
  article_id: string;
  action: string;
  wordpress_post_id?: number;
  details: string;
}) {
  try {
    await supabase
      .from('publishing_logs')
      .insert({
        user_id: logData.user_id,
        article_id: logData.article_id,
        action: logData.action,
        wordpress_post_id: logData.wordpress_post_id,
        details: logData.details,
        created_at: new Date().toISOString()
      })
  } catch (error) {
    console.error('❌ Error logging publishing activity:', error)
  }
}