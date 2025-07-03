
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Helper function to add progress events
async function addProgressEvent(
  supabase: any,
  articleId: string,
  customerId: string,
  eventType: string,
  progressPercentage: number,
  estimatedCompletion?: string,
  eventData?: any
) {
  try {
    const { data, error } = await supabase
      .from('processing_events')
      .insert({
        article_id: articleId,
        customer_id: customerId,
        event_type: eventType,
        progress_percentage: progressPercentage,
        estimated_completion: estimatedCompletion,
        event_data: eventData || {}
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding progress event:', error);
      return null;
    }

    console.log(`Progress event added: ${eventType} (${progressPercentage}%) for article ${articleId}`);
    return data;
  } catch (error) {
    console.error('Failed to add progress event:', error);
    return null;
  }
}

// Calculate estimated completion time based on event type
function calculateEstimatedCompletion(eventType: string): string {
  const now = new Date();
  let minutesToAdd = 0;

  switch (eventType) {
    case 'transcript_extracted':
      minutesToAdd = 15; // 15 minutes remaining
      break;
    case 'ai_processing':
      minutesToAdd = 10; // 10 minutes remaining
      break;
    case 'enhancement_started':
      minutesToAdd = 5; // 5 minutes remaining
      break;
    case 'publishing':
      minutesToAdd = 2; // 2 minutes remaining
      break;
    case 'completed':
      return now.toISOString(); // Already completed
    default:
      minutesToAdd = 20; // Default fallback
  }

  now.setMinutes(now.getMinutes() + minutesToAdd);
  return now.toISOString();
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    const url = new URL(req.url)
    const pathname = url.pathname

    // GET /progress-tracker/articles/{id} - Get progress for specific article
    if (req.method === 'GET' && pathname.match(/\/articles\/(.+)/)) {
      const articleId = pathname.split('/').pop()
      
      const { data: events, error } = await supabase
        .from('processing_events')
        .select('*')
        .eq('article_id', articleId)
        .order('created_at', { ascending: false })

      if (error) {
        throw new Error(`Failed to fetch progress: ${error.message}`)
      }

      return new Response(
        JSON.stringify({
          success: true,
          events: events || [],
          currentStage: events?.[0]?.event_type || 'pending',
          progress: events?.[0]?.progress_percentage || 0
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // POST /progress-tracker/events - Add progress event
    if (req.method === 'POST' && pathname === '/events') {
      const { 
        articleId, 
        customerId, 
        eventType, 
        progressPercentage,
        eventData 
      } = await req.json()

      if (!articleId || !customerId || !eventType || progressPercentage === undefined) {
        return new Response(
          JSON.stringify({ 
            error: 'Missing required fields: articleId, customerId, eventType, progressPercentage' 
          }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      const estimatedCompletion = calculateEstimatedCompletion(eventType)
      
      const event = await addProgressEvent(
        supabase,
        articleId,
        customerId,
        eventType,
        progressPercentage,
        estimatedCompletion,
        eventData
      )

      if (!event) {
        return new Response(
          JSON.stringify({ error: 'Failed to add progress event' }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      return new Response(
        JSON.stringify({
          success: true,
          event: event
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // GET /progress-tracker/queue/{customerId} - Get queue status
    if (req.method === 'GET' && pathname.match(/\/queue\/(.+)/)) {
      const customerId = pathname.split('/').pop()
      
      const { data: queueItems, error } = await supabase
        .from('content_queue')
        .select('*')
        .eq('client_id', customerId)
        .order('scheduled_for', { ascending: true })

      if (error) {
        throw new Error(`Failed to fetch queue status: ${error.message}`)
      }

      const pending = queueItems?.filter(item => item.status === 'pending') || []
      const position = pending.findIndex(item => item.client_id === customerId) + 1
      const totalInQueue = pending.length
      const estimatedWaitTime = position * 5 // Rough estimate

      return new Response(
        JSON.stringify({
          success: true,
          queueStatus: {
            position,
            totalInQueue,
            estimatedWaitTime
          },
          items: queueItems || []
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Not found' }),
      { 
        status: 404, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Progress tracker error:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Internal server error',
        success: false 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
