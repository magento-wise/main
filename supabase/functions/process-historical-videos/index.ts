import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ProcessHistoricalVideosRequest {
  channelId: string;
  userId: string;
  customerId: string;
  months: number;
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
    const { channelId, userId, customerId, months, debugMode }: ProcessHistoricalVideosRequest = await req.json()

    if (debugMode) {
      console.log('🔍 DEBUG - Process Historical Videos Request:', {
        channelId,
        userId,
        customerId,
        months,
        debugMode
      })
    }

    // Validate required parameters
    if (!channelId || !userId || !customerId) {
      throw new Error('Missing required parameters: channelId, userId, customerId')
    }

    // Check if user is authorized (only yacov@ygl.co.il for now)
    const { data: userData } = await supabase.auth.admin.getUserById(userId)
    if (!userData.user || userData.user.email !== 'yacov@ygl.co.il') {
      throw new Error('Historical processing is only available to authorized debug users')
    }

    // Get channel information
    const { data: channel, error: channelError } = await supabase
      .from('youtube_channels')
      .select('*')
      .eq('channel_id', channelId)
      .eq('user_id', customerId)
      .single()

    if (channelError || !channel) {
      throw new Error('Channel not found or access denied')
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
        target_months: months,
        processed_videos: 0,
        total_videos: 0
      }
    }

    const { error: updateError } = await supabase
      .from('youtube_channels')
      .update({ metadata: updatedMetadata })
      .eq('channel_id', channelId)
      .eq('user_id', customerId)

    if (updateError) {
      throw new Error('Failed to update channel processing status')
    }

    // Start background processing (this would be a separate job in production)
    // For now, we'll simulate the processing
    if (debugMode) {
      console.log('🔍 DEBUG - Starting historical processing for channel:', channel.channel_name)
    }

    // In a real implementation, this would trigger a background job
    // For now, we'll just return success and let the actual processing happen separately
    const response = {
      success: true,
      message: 'Historical processing started successfully',
      channelId,
      months,
      status: 'processing' as const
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