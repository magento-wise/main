import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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

    console.log('🔍 Creating test data for Content Pipeline...')

    // First, check if we have any customers
    const { data: customers, error: customersError } = await supabase
      .from('customers')
      .select('id, user_id')
      .limit(1)

    if (customersError) {
      console.error('❌ Error fetching customers:', customersError)
      return new Response(JSON.stringify({ error: customersError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    let customerId: string
    let userId: string

    if (customers && customers.length > 0) {
      customerId = customers[0].id
      userId = customers[0].user_id
      console.log('✅ Using existing customer:', customerId)
    } else {
      // Create a test customer
      const { data: newCustomer, error: createCustomerError } = await supabase
        .from('customers')
        .insert({
          full_name: 'Test Customer',
          email: 'test@example.com',
          user_id: crypto.randomUUID()
        })
        .select('id, user_id')
        .single()

      if (createCustomerError) {
        console.error('❌ Error creating customer:', createCustomerError)
        return new Response(JSON.stringify({ error: createCustomerError.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }

      customerId = newCustomer.id
      userId = newCustomer.user_id
      console.log('✅ Created new customer:', customerId)
    }

    // Create test article previews
    const testPreviews = []
    for (let i = 1; i <= 5; i++) {
      testPreviews.push({
        video_id: `test_video_${i}`,
        video_title: `Test Video ${i} - Content Pipeline Test`,
        suggested_title: `How to Test Content Pipeline ${i}`,
        summary: `This is test preview ${i} for testing the Content Pipeline tabs. This should appear in the New Suggestions tab.`,
        strategic_fit: ['High', 'Medium', 'Low'][i % 3],
        strategic_value: ['High', 'Medium', 'Low'][(i + 1) % 3],
        channel_name: `Test Channel ${i}`,
        video_duration: `PT${10 + (i % 10)}M${30 + (i % 30)}S`,
        video_url: `https://www.youtube.com/watch?v=test_video_${i}`,
        status: 'pending',
        user_id: userId,
        customer_id: customerId
      })
    }

    const { data: createdPreviews, error: previewsError } = await supabase
      .from('article_previews')
      .insert(testPreviews)
      .select('id, video_title, status')

    if (previewsError) {
      console.error('❌ Error creating previews:', previewsError)
      return new Response(JSON.stringify({ error: previewsError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    console.log('✅ Created previews:', createdPreviews?.length)

    // Create test articles for different stages
    const testArticles = [
      {
        customer_id: customerId,
        title: 'Test Article 1 - Queued for Generation',
        content: 'This is a test article in queued_for_generation stage.',
        workflow_stage: 'queued_for_generation',
        status: 'pending'
      },
      {
        customer_id: customerId,
        title: 'Test Article 2 - Awaiting Final Approval',
        content: 'This is a test article in awaiting_final_approval stage.',
        workflow_stage: 'awaiting_final_approval',
        status: 'pending'
      },
      {
        customer_id: customerId,
        title: 'Test Article 3 - Queued for Publishing',
        content: 'This is a test article in queued_for_publishing stage.',
        workflow_stage: 'queued_for_publishing',
        status: 'pending'
      },
      {
        customer_id: customerId,
        title: 'Test Article 4 - Published',
        content: 'This is a test article in published stage.',
        workflow_stage: 'published',
        status: 'published'
      }
    ]

    const { data: createdArticles, error: articlesError } = await supabase
      .from('articles')
      .insert(testArticles)
      .select('id, title, workflow_stage, status')

    if (articlesError) {
      console.error('❌ Error creating articles:', articlesError)
      return new Response(JSON.stringify({ error: articlesError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    console.log('✅ Created articles:', createdArticles?.length)

    // Get final counts
    const { data: previewCounts } = await supabase
      .from('article_previews')
      .select('status')
      .eq('customer_id', customerId)

    const { data: articleCounts } = await supabase
      .from('articles')
      .select('workflow_stage')
      .eq('customer_id', customerId)

    const statusCounts = previewCounts?.reduce((acc, preview) => {
      acc[preview.status] = (acc[preview.status] || 0) + 1
      return acc
    }, {} as Record<string, number>) || {}

    const stageCounts = articleCounts?.reduce((acc, article) => {
      acc[article.workflow_stage] = (acc[article.workflow_stage] || 0) + 1
      return acc
    }, {} as Record<string, number>) || {}

    const result = {
      success: true,
      message: 'Test data created successfully',
      data: {
        customer_id: customerId,
        previews_created: createdPreviews?.length || 0,
        articles_created: createdArticles?.length || 0,
        preview_status_counts: statusCounts,
        article_stage_counts: stageCounts
      }
    }

    console.log('✅ Test data creation completed:', result)

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('❌ Unexpected error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
}) 