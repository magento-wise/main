import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface JobData {
  jobType: string;
  jobData: any;
  userId: string;
  customerId?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const { jobType, jobData, userId, customerId }: JobData = await req.json()
    
    console.log(`🚀 Processing job: ${jobType} for user: ${userId}`)

    // Start job execution
    const startTime = new Date().toISOString()
    let jobResult: any = {}
    let jobStatus: 'completed' | 'failed' = 'completed'
    let errorMessage: string | null = null

    try {
      // Route to appropriate job processor
      switch (jobType) {
        case 'youtube_monitor':
          jobResult = await processYouTubeMonitor(supabase, jobData, userId, customerId)
          break
        case 'process_content_queue':
          jobResult = await processContentQueue(supabase, jobData, userId, customerId)
          break
        case 'publish_articles':
          jobResult = await processArticlePublishing(supabase, jobData, userId, customerId)
          break
        case 'api_key_rotation':
          jobResult = await processAPIKeyRotation(supabase, jobData, userId)
          break
        default:
          throw new Error(`Unknown job type: ${jobType}`)
      }
    } catch (error) {
      console.error(`❌ Job ${jobType} failed:`, error)
      jobStatus = 'failed'
      errorMessage = error.message
      jobResult = { error: error.message }
    }

    const endTime = new Date().toISOString()
    const duration = new Date(endTime).getTime() - new Date(startTime).getTime()

    // Log job execution to history
    const { error: logError } = await supabase
      .from('job_history')
      .insert({
        job_type: jobType,
        user_id: userId,
        user_id: customerId,
        status: jobStatus,
        started_at: startTime,
        completed_at: endTime,
        duration_ms: duration,
        error_message: errorMessage,
        result_data: jobResult
      })

    if (logError) {
      console.error('Failed to log job history:', logError)
    }

    console.log(`✅ Job ${jobType} completed in ${duration}ms`)

    return new Response(
      JSON.stringify({
        success: jobStatus === 'completed',
        jobType,
        result: jobResult,
        duration: duration,
        error: errorMessage
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: jobStatus === 'completed' ? 200 : 500
      }
    )

  } catch (error) {
    console.error('Job processor error:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})

// YouTube Channel Monitoring Job
async function processYouTubeMonitor(supabase: any, jobData: any, userId: string, customerId?: string) {
  console.log('📺 Processing YouTube monitor job:', jobData)
  
  const { channelId, timeRange = '7days' } = jobData
  
  // Call existing historical videos processing function
  const { data: result, error } = await supabase.functions.invoke('process-historical-videos', {
    body: {
      channel_id: channelId,
      user_id: userId,
      time_range: timeRange,
      automated: true
    }
  })
  
  if (error) throw error
  
  return {
    channelId,
    videosProcessed: result?.videos_processed || 0,
    previewsGenerated: result?.previews_generated || 0,
    timeRange
  }
}

// Content Queue Processing Job
async function processContentQueue(supabase: any, jobData: any, userId: string, customerId?: string) {
  console.log('📝 Processing content queue job:', jobData)
  
  const { batchSize = 5, priority = 'normal' } = jobData
  
  // Get pending content from queue
  const { data: queueItems, error: queueError } = await supabase
    .from('content_queue')
    .select('*')
    .eq('status', 'pending')
    .eq('client_id', customerId)
    .order('priority', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(batchSize)

  if (queueError) throw queueError

  let processed = 0
  let failed = 0

  for (const item of queueItems || []) {
    try {
      // Update status to processing
      await supabase
        .from('content_queue')
        .update({ 
          status: 'processing',
          processing_started_at: new Date().toISOString()
        })
        .eq('id', item.id)

      // Process the content item (call your existing generation functions)
      const { error: processError } = await supabase.functions.invoke('unified-article-generation', {
        body: {
          user_id: userId,
          user_id: customerId,
          video_id: item.video_id,
          queue_item_id: item.id
        }
      })

      if (processError) {
        throw processError
      }

      // Update status to completed
      await supabase
        .from('content_queue')
        .update({ 
          status: 'completed',
          processed_at: new Date().toISOString()
        })
        .eq('id', item.id)

      processed++
    } catch (error) {
      console.error(`Failed to process queue item ${item.id}:`, error)
      
      await supabase
        .from('content_queue')
        .update({ 
          status: 'failed',
          last_error: error.message,
          retry_count: (item.retry_count || 0) + 1
        })
        .eq('id', item.id)

      failed++
    }
  }

  return {
    totalItems: queueItems?.length || 0,
    processed,
    failed,
    batchSize
  }
}

// Article Publishing Job
async function processArticlePublishing(supabase: any, jobData: any, userId: string, customerId?: string) {
  console.log('📰 Processing article publishing job:', jobData)
  
  const { batchSize = 3, publishMethod = 'auto_wordpress' } = jobData
  
  // Get ready-to-publish articles
  const { data: articles, error: articlesError } = await supabase
    .from('publishing_queue')
    .select('*, articles(*)')
    .eq('status', 'pending')
    .eq('user_id', customerId)
    .lte('scheduled_date', new Date().toISOString())
    .order('scheduled_date', { ascending: true })
    .limit(batchSize)

  if (articlesError) throw articlesError

  let published = 0
  let failed = 0

  for (const item of articles || []) {
    try {
      // Update status to publishing
      await supabase
        .from('publishing_queue')
        .update({ status: 'publishing' })
        .eq('id', item.id)

      // Call WordPress publishing function
      const { error: publishError } = await supabase.functions.invoke('publish-to-wordpress', {
        body: {
          article_id: item.article_id,
          user_id: userId,
          user_id: customerId,
          queue_item_id: item.id
        }
      })

      if (publishError) {
        throw publishError
      }

      // Update status to completed
      await supabase
        .from('publishing_queue')
        .update({ 
          status: 'completed',
          published_at: new Date().toISOString()
        })
        .eq('id', item.id)

      published++
    } catch (error) {
      console.error(`Failed to publish article ${item.article_id}:`, error)
      
      await supabase
        .from('publishing_queue')
        .update({ 
          status: 'failed',
          error_message: error.message
        })
        .eq('id', item.id)

      failed++
    }
  }

  return {
    totalArticles: articles?.length || 0,
    published,
    failed,
    publishMethod
  }
}

// API Key Rotation Job
async function processAPIKeyRotation(supabase: any, jobData: any, userId: string) {
  console.log('🔑 Processing API key rotation job:', jobData)
  
  const { provider, forceRotation = false } = jobData
  
  // Call existing API key rotation function
  const { data: result, error } = await supabase.functions.invoke('force-api-key-rotation', {
    body: {
      user_id: userId,
      provider,
      force: forceRotation
    }
  })
  
  if (error) throw error
  
  return {
    provider,
    rotated: result?.rotated || false,
    newKeyId: result?.new_key_id,
    reason: result?.reason
  }
}