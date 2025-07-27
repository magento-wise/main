import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface WebhookPayload {
  call_id: string;
  caller_number: string;
  callee_number: string;
  duration: number;
  recording_url: string;
  call_direction: "inbound" | "outbound";
  agent_id: string;
  timestamp: string;
}

const ALLOWED_AUDIO_FORMATS = ['mp3', 'wav', 'm4a', 'aac', 'ogg'];
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Only allow POST requests
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse request body
    const payload: WebhookPayload = await req.json()

    // Validate required fields
    if (!payload.agent_id || !payload.recording_url || !payload.call_id) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing required fields: agent_id, recording_url, and call_id are required' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validate audio file format
    const audioUrl = payload.recording_url.toLowerCase()
    const fileExtension = audioUrl.split('.').pop()
    
    if (!fileExtension || !ALLOWED_AUDIO_FORMATS.includes(fileExtension)) {
      return new Response(
        JSON.stringify({ 
          error: `Invalid audio format. Allowed formats: ${ALLOWED_AUDIO_FORMATS.join(', ')}` 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validate call direction
    if (!['inbound', 'outbound'].includes(payload.call_direction)) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid call_direction. Must be "inbound" or "outbound"' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Verify agent exists
    const { data: agent, error: userError } = await supabaseClient
      .from('auth.users')
      .select('id')
      .eq('id', payload.agent_id)
      .single()

    if (userError || !agent) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid agent_id: user not found' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Download and validate audio file
    let audioFileSize = 0
    let audioFileName = `call_${payload.call_id}.${fileExtension}`

    try {
      const audioResponse = await fetch(payload.recording_url)
      if (!audioResponse.ok) {
        throw new Error(`Failed to fetch audio file: ${audioResponse.statusText}`)
      }

      const contentLength = audioResponse.headers.get('content-length')
      if (contentLength) {
        audioFileSize = parseInt(contentLength)
        if (audioFileSize > MAX_FILE_SIZE) {
          return new Response(
            JSON.stringify({ 
              error: `Audio file too large: ${audioFileSize / (1024 * 1024)}MB. Maximum: ${MAX_FILE_SIZE / (1024 * 1024)}MB` 
            }),
            { 
              status: 400, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }
      }

      // Get audio blob for storage
      const audioBlob = await audioResponse.blob()
      
      // Upload to Supabase Storage
      const storagePath = `sales-calls/${payload.agent_id}/${audioFileName}`
      const { data: uploadData, error: uploadError } = await supabaseClient.storage
        .from('audio-files')
        .upload(storagePath, audioBlob, {
          contentType: audioResponse.headers.get('content-type') || 'audio/mpeg',
          upsert: false
        })

      if (uploadError) {
        console.error('Storage upload error:', uploadError)
        return new Response(
          JSON.stringify({ 
            error: 'Failed to store audio file',
            details: uploadError.message 
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      // Get public URL for stored file
      const { data: urlData } = supabaseClient.storage
        .from('audio-files')
        .getPublicUrl(storagePath)

      // Create sales call record
      const callData = {
        id: payload.call_id, // Use the provided call_id
        sales_person_id: payload.agent_id,
        customer_info: {
          caller_number: payload.caller_number,
          callee_number: payload.callee_number,
          call_direction: payload.call_direction
        },
        audio_url: urlData.publicUrl,
        audio_filename: audioFileName,
        audio_size_bytes: audioFileSize,
        duration_seconds: payload.duration,
        status: 'uploaded',
        metadata: {
          original_url: payload.recording_url,
          timestamp: payload.timestamp,
          webhook_received_at: new Date().toISOString(),
          caller_number: payload.caller_number,
          callee_number: payload.callee_number,
          call_direction: payload.call_direction,
          pbx_call_id: payload.call_id
        }
      }

      const { data: callRecord, error: insertError } = await supabaseClient
        .from('sales_calls')
        .insert(callData)
        .select()
        .single()

      if (insertError) {
        console.error('Database insert error:', insertError)
        
        // Clean up uploaded file if database insert fails
        await supabaseClient.storage
          .from('audio-files')
          .remove([storagePath])

        return new Response(
          JSON.stringify({ 
            error: 'Failed to create call record',
            details: insertError.message 
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      // Add to processing queue for transcription
      const queueData = {
        call_id: callRecord.id,
        processing_step: 'transcription',
        status: 'pending',
        priority: 5
      }

      const { error: queueError } = await supabaseClient
        .from('processing_queue')
        .insert(queueData)

      if (queueError) {
        console.error('Queue insert error:', queueError)
        // Don't fail the request, just log the error
      }

      // Return success response
      return new Response(
        JSON.stringify({
          success: true,
          callId: callRecord.id,
          message: 'Audio file received and stored successfully',
          data: {
            callId: callRecord.id,
            status: callRecord.status,
            audioUrl: callRecord.audio_url,
            filename: callRecord.audio_filename,
            size: callRecord.audio_size_bytes,
            createdAt: callRecord.created_at
          }
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )

    } catch (audioError) {
      console.error('Audio processing error:', audioError)
      return new Response(
        JSON.stringify({ 
          error: 'Failed to process audio file',
          details: audioError.message 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

  } catch (error) {
    console.error('Webhook error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})