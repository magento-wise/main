import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const url = new URL(req.url)
    const action = url.pathname.split('/').pop()

    switch (action) {
      case 'trigger':
        return await triggerHook(req, supabase)
      case 'setup-defaults':
        return await setupDefaultHooks(req, supabase)
      case 'list':
        return await listUserHooks(req, supabase)
      case 'update':
        return await updateHook(req, supabase)
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        )
    }

  } catch (error) {
    console.error('Agent hooks error:', error)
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

// Trigger a specific agent hook
async function triggerHook(req: Request, supabase: any) {
  const { hookId, hookName, userId, customerId, parameters = {} } = await req.json()

  console.log(`🎯 Triggering agent hook: ${hookName || hookId}`)

  // Get hook configuration
  let hook;
  if (hookId) {
    const { data, error } = await supabase
      .from('agent_hooks')
      .select('*')
      .eq('id', hookId)
      .eq('user_id', userId)
      .single()

    if (error) throw error
    hook = data
  } else if (hookName) {
    const { data, error } = await supabase
      .from('agent_hooks')
      .select('*')
      .eq('hook_name', hookName)
      .eq('user_id', userId)
      .single()

    if (error) throw error
    hook = data
  } else {
    throw new Error('Either hookId or hookName is required')
  }

  if (!hook?.is_enabled) {
    throw new Error('Hook is disabled')
  }

  // Execute the hook based on its type
  let result: any = {}

  switch (hook.hook_name) {
    case 'monitor_youtube':
      result = await executeYouTubeMonitoring(supabase, hook, parameters)
      break
    case 'process_queue':
      result = await executeContentQueueProcessing(supabase, hook, parameters)
      break
    case 'publish_articles':
      result = await executeArticlePublishing(supabase, hook, parameters)
      break
    case 'rotate_api_keys':
      result = await executeAPIKeyRotation(supabase, hook, parameters)
      break
    case 'sync_channels':
      result = await executeSyncChannels(supabase, hook, parameters)
      break
    default:
      throw new Error(`Unknown hook: ${hook.hook_name}`)
  }

  // Update hook usage statistics
  await supabase
    .from('agent_hooks')
    .update({
      last_triggered_at: new Date().toISOString(),
      trigger_count: (hook.trigger_count || 0) + 1
    })
    .eq('id', hook.id)

  return new Response(
    JSON.stringify({
      success: true,
      hook: hook.hook_name,
      result,
      message: `Hook ${hook.display_name} executed successfully`
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

// Setup default hooks for a user
async function setupDefaultHooks(req: Request, supabase: any) {
  const { userId, customerId } = await req.json()

  console.log(`🔧 Setting up default agent hooks for user: ${userId}`)

  const defaultHooks = [
    {
      hook_name: 'monitor_youtube',
      display_name: 'Monitor YouTube Channels',
      description: 'Scan YouTube channels for new videos and create article previews',
      hook_type: 'manual',
      config: {
        default_time_range: '7days',
        auto_approve: false,
        batch_size: 10
      }
    },
    {
      hook_name: 'process_queue',
      display_name: 'Process Content Queue',
      description: 'Process pending content in the queue and generate articles',
      hook_type: 'manual',
      config: {
        batch_size: 5,
        priority_first: true
      }
    },
    {
      hook_name: 'publish_articles',
      display_name: 'Publish Ready Articles',
      description: 'Publish approved articles to WordPress automatically',
      hook_type: 'manual',
      config: {
        batch_size: 3,
        check_schedule: true
      }
    },
    {
      hook_name: 'rotate_api_keys',
      display_name: 'Rotate API Keys',
      description: 'Force rotation of API keys to optimize usage and avoid limits',
      hook_type: 'manual',
      config: {
        providers: ['youtube', 'openai', 'anthropic']
      }
    },
    {
      hook_name: 'sync_channels',
      display_name: 'Sync Channel Data',
      description: 'Synchronize YouTube channel information and statistics',
      hook_type: 'manual',
      config: {
        include_analytics: true,
        update_avatars: true
      }
    }
  ]

  const insertData = defaultHooks.map(hook => ({
    ...hook,
    user_id: userId,
    customer_id: customerId,
    is_enabled: true
  }))

  // Insert hooks, ignore conflicts (in case they already exist)
  const { data: hooks, error } = await supabase
    .from('agent_hooks')
    .upsert(insertData, { onConflict: 'user_id,hook_name' })
    .select()

  if (error) throw error

  return new Response(
    JSON.stringify({
      success: true,
      hooks,
      message: `Created ${hooks?.length || 0} default agent hooks`
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

// List user's agent hooks
async function listUserHooks(req: Request, supabase: any) {
  const url = new URL(req.url)
  const userId = url.searchParams.get('userId')

  const { data: hooks, error } = await supabase
    .from('agent_hooks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error

  return new Response(
    JSON.stringify({
      success: true,
      hooks
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

// Update hook configuration
async function updateHook(req: Request, supabase: any) {
  const { hookId, updates } = await req.json()

  const { data: hook, error } = await supabase
    .from('agent_hooks')
    .update(updates)
    .eq('id', hookId)
    .select()
    .single()

  if (error) throw error

  return new Response(
    JSON.stringify({
      success: true,
      hook,
      message: 'Hook updated successfully'
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

// Hook execution functions
async function executeYouTubeMonitoring(supabase: any, hook: any, parameters: any) {
  const { channels, timeRange = '7days' } = { ...hook.config, ...parameters }
  
  console.log('📺 Executing YouTube monitoring hook')

  // If no specific channels provided, get user's monitored channels
  let channelsToProcess = channels
  if (!channelsToProcess) {
    // You could get this from user's channel preferences or customer settings
    const { data: customerData } = await supabase
      .from('customers')
      .select('strategy_settings')
      .eq('user_id', hook.user_id)
      .single()

    const strategySettings = customerData?.strategy_settings as any || {}
    channelsToProcess = strategySettings.monitored_channels || []
  }

  let totalVideos = 0
  let totalPreviews = 0

  for (const channelId of channelsToProcess) {
    try {
      const { data: result, error } = await supabase.functions.invoke('job-processor', {
        body: {
          jobType: 'youtube_monitor',
          jobData: { channelId, timeRange },
          userId: hook.user_id,
          customerId: hook.customer_id
        }
      })

      if (!error && result?.success) {
        totalVideos += result.result?.videosProcessed || 0
        totalPreviews += result.result?.previewsGenerated || 0
      }
    } catch (error) {
      console.error(`Failed to process channel ${channelId}:`, error)
    }
  }

  return {
    channelsProcessed: channelsToProcess.length,
    totalVideos,
    totalPreviews,
    timeRange
  }
}

async function executeContentQueueProcessing(supabase: any, hook: any, parameters: any) {
  const { batchSize = 5 } = { ...hook.config, ...parameters }
  
  console.log('📝 Executing content queue processing hook')

  const { data: result, error } = await supabase.functions.invoke('job-processor', {
    body: {
      jobType: 'process_content_queue',
      jobData: { batchSize },
      userId: hook.user_id,
      customerId: hook.customer_id
    }
  })

  if (error) throw error
  return result?.result || {}
}

async function executeArticlePublishing(supabase: any, hook: any, parameters: any) {
  const { batchSize = 3, publishMethod = 'auto_wordpress' } = { ...hook.config, ...parameters }
  
  console.log('📰 Executing article publishing hook')

  const { data: result, error } = await supabase.functions.invoke('job-processor', {
    body: {
      jobType: 'publish_articles',
      jobData: { batchSize, publishMethod },
      userId: hook.user_id,
      customerId: hook.customer_id
    }
  })

  if (error) throw error
  return result?.result || {}
}

async function executeAPIKeyRotation(supabase: any, hook: any, parameters: any) {
  const { providers = ['youtube'], forceRotation = false } = { ...hook.config, ...parameters }
  
  console.log('🔑 Executing API key rotation hook')

  let results = []
  for (const provider of providers) {
    try {
      const { data: result, error } = await supabase.functions.invoke('job-processor', {
        body: {
          jobType: 'api_key_rotation',
          jobData: { provider, forceRotation },
          userId: hook.user_id
        }
      })

      results.push({
        provider,
        success: !error && result?.success,
        result: result?.result || {},
        error: error?.message
      })
    } catch (error) {
      results.push({
        provider,
        success: false,
        error: error.message
      })
    }
  }

  return { providers: results }
}

async function executeSyncChannels(supabase: any, hook: any, parameters: any) {
  console.log('🔄 Executing sync channels hook')

  // Call existing sync function
  const { data: result, error } = await supabase.functions.invoke('sync-youtube-keys-from-secrets', {
    body: {
      user_id: hook.user_id,
      include_analytics: hook.config?.include_analytics || true
    }
  })

  if (error) throw error
  
  return {
    channelsSynced: result?.channels_synced || 0,
    keysUpdated: result?.keys_updated || 0
  }
}