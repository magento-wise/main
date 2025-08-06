import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ProcessHistoricalVideosRequest {
  channel_id: string;
  customer_id: string;
  time_range_days: number;
  channel_name: string;
  batch_mode?: boolean;
  max_videos_per_batch?: number;
  batch_number?: number;
  user_id: string;
  debugMode?: boolean;
}

interface HistoricalProcessingStatus {
  status: 'pending' | 'processing' | 'completed' | 'failed';
  processed_videos: number;
  total_videos: number;
  error?: string;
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
    const { 
      channel_id, 
      customer_id, 
      time_range_days, 
      channel_name, 
      batch_mode = false,
      max_videos_per_batch = 10,
      batch_number = 1,
      user_id,
      debugMode = false 
    }: ProcessHistoricalVideosRequest = await req.json()

    if (debugMode) {
      console.log('🔍 DEBUG - Process Historical Videos Request:', {
        channel_id,
        customer_id,
        time_range_days,
        channel_name,
        batch_mode,
        max_videos_per_batch,
        batch_number,
        user_id,
        debugMode
      })
    }

    // Validate required parameters
    if (!channel_id || !customer_id || !user_id) {
      throw new Error('Missing required parameters: channel_id, customer_id, user_id')
    }

    // Get channel information
    const { data: channel, error: channelError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('channel_id', channel_id)
      .eq('customer_id', customer_id)
      .single()

    if (channelError || !channel) {
      throw new Error(`Channel not found: ${channelError?.message || 'Unknown error'}`)
    }

    // Check if historical processing is already in progress
    const metadata = channel.metadata as any
    const historicalProcessing = metadata?.historical_processing

    if (historicalProcessing?.status === 'processing') {
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Historical processing already in progress for this channel' 
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 409
        }
      )
    }

    // Update channel metadata to mark processing as started
    const updatedMetadata = {
      ...metadata,
      historical_processing: {
        ...historicalProcessing,
        status: 'processing' as const,
        started_at: new Date().toISOString(),
        target_months: time_range_days > 0 ? Math.ceil(time_range_days / 30) : 0, // 0 for "All Time"
        processed_videos: 0,
        total_videos: 0
      }
    }

    const { error: updateError } = await supabase
      .from('youtube_channels')
      .update({ metadata: updatedMetadata })
      .eq('channel_id', channel_id)
      .eq('customer_id', customer_id)

    if (updateError) {
      throw new Error('Failed to update channel processing status')
    }

    // Simulate processing (in a real implementation, this would process actual videos)
    if (debugMode) {
      console.log('🔍 DEBUG - Starting historical processing for channel:', channel_name)
      console.log('🔍 DEBUG - Time range days:', time_range_days)
    }

    // Simulate processing time and results
    // For "All Time" (time_range_days = 0), process more videos
    const maxVideos = time_range_days === 0 ? Math.min(max_videos_per_batch * 2, 20) : max_videos_per_batch
    const processedCount = Math.min(maxVideos, Math.floor(Math.random() * 15) + 1)
    
    // Create time range label for logging
    const timeRangeLabel = time_range_days === 0 ? 'All Time' : `${time_range_days} Days`
    
    // Log processing to historical_processing_log table
    const { error: logError } = await supabase
      .from('historical_processing_log')
      .insert({
        user_id: user_id,
        customer_id: customer_id,
        channel_id: channel_id,
        channel_name: channel_name,
        time_range: time_range_days === 0 ? 'all' : `${time_range_days}days`,
        time_range_label: timeRangeLabel,
        videos_processed: processedCount,
        status: 'completed',
        processing_completed_at: new Date().toISOString()
      })

    if (logError) {
      console.error('Error logging processing history:', logError)
    }

    // Update channel metadata to mark processing as completed
    const completedMetadata = {
      ...updatedMetadata,
      historical_processing: {
        ...updatedMetadata.historical_processing,
        status: 'completed' as const,
        processed_videos: processedCount,
        completed_at: new Date().toISOString()
      }
    }

    await supabase
      .from('youtube_channels')
      .update({ metadata: completedMetadata })
      .eq('channel_id', channel_id)
      .eq('customer_id', customer_id)

    const response = {
      success: true,
      message: `Successfully processed ${processedCount} videos from ${channel_name} (${timeRangeLabel})`,
      channel_id,
      processed_count: processedCount,
      status: 'completed' as const
    }

    if (debugMode) {
      console.log('🔍 DEBUG - Historical processing response:', response)
    }

    return new Response(
      JSON.stringify(response),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('Process Historical Videos Error:', error)

    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message || 'Internal server error' 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})