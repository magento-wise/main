import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface WebhookPayload {
  callId?: string
  salesPersonId: string
  audioUrl: string
  metadata?: {
    duration?: number
    timestamp?: string
    customerInfo?: any
    source?: string
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const payload: WebhookPayload = await req.json()
    
    // Validate required fields
    if (!payload.salesPersonId || !payload.audioUrl) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing required fields: salesPersonId and audioUrl are required' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validate audio URL format
    if (!isValidAudioUrl(payload.audioUrl)) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid audio URL format. Supported formats: MP3, WAV, M4A' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Generate call ID if not provided
    const callId = payload.callId || crypto.randomUUID()

    // Validate file size and format
    const audioValidation = await validateAudioFile(payload.audioUrl)
    if (!audioValidation.valid) {
      return new Response(
        JSON.stringify({ error: audioValidation.error }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Store audio file in Supabase Storage
    const storedAudioUrl = await storeAudioFile(supabaseClient, callId, payload.audioUrl)

    // Create call record in database
    const callData = {
      id: callId,
      sales_person_id: payload.salesPersonId,
      audio_url: storedAudioUrl,
      original_audio_url: payload.audioUrl,
      duration_seconds: audioValidation.duration,
      file_size: audioValidation.fileSize,
      audio_format: audioValidation.format,
      status: 'uploaded',
      processing_status: 'pending',
      customer_info: payload.metadata?.customerInfo || {},
      metadata: {
        ...payload.metadata,
        source: payload.metadata?.source || 'webhook',
        receivedAt: new Date().toISOString(),
        fileValidation: audioValidation
      }
    }

    const { data: callRecord, error: insertError } = await supabaseClient
      .from('sales_calls')
      .insert(callData)
      .select()
      .single()

    if (insertError) {
      console.error('Error inserting call record:', insertError)
      return new Response(
        JSON.stringify({ error: 'Failed to create call record' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Start processing pipeline automatically
    try {
      console.log(`Starting processing pipeline for call ${callId}`)
      
      const { data: orchestratorData, error: orchestratorError } = await supabaseClient.functions.invoke('orchestrate-processing', {
        body: {
          action: 'start',
          callId,
          audioUrl: storedAudioUrl,
          metadata: callData.metadata
        }
      })

      if (orchestratorError) {
        console.error('Error starting processing pipeline:', orchestratorError)
        // Update call status to indicate processing failed to start
        await supabaseClient
          .from('sales_calls')
          .update({ 
            status: 'processing_failed',
            processing_status: 'failed_to_start',
            metadata: {
              ...callData.metadata,
              processingError: orchestratorError.message
            }
          })
          .eq('id', callId)
      } else {
        console.log('Processing pipeline started successfully:', orchestratorData)
        // Update call status to indicate processing started
        await supabaseClient
          .from('sales_calls')
          .update({ 
            status: 'processing',
            processing_status: 'pipeline_started'
          })
          .eq('id', callId)
      }
    } catch (processingError) {
      console.error('Error starting processing pipeline:', processingError)
      // Update call status to indicate processing failed to start
      await supabaseClient
        .from('sales_calls')
        .update({ 
          status: 'processing_failed',
          processing_status: 'failed_to_start',
          metadata: {
            ...callData.metadata,
            processingError: processingError.message
          }
        })
        .eq('id', callId)
    }

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        callId,
        message: 'Call received and processing started',
        data: {
          callId,
          audioUrl: storedAudioUrl,
          status: 'uploaded',
          processingStatus: 'pending',
          duration: audioValidation.duration,
          fileSize: audioValidation.fileSize,
          format: audioValidation.format,
          createdAt: callRecord.created_at
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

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

function isValidAudioUrl(url: string): boolean {
  try {
    const urlObj = new URL(url)
    const pathname = urlObj.pathname.toLowerCase()
    const validExtensions = ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac']
    
    return validExtensions.some(ext => pathname.endsWith(ext)) ||
           url.includes('audio') ||
           url.includes('sound') ||
           url.includes('recording')
  } catch {
    return false
  }
}

async function validateAudioFile(audioUrl: string): Promise<{
  valid: boolean
  error?: string
  duration?: number
  fileSize?: number
  format?: string
}> {
  try {
    // Fetch file headers to get basic info
    const response = await fetch(audioUrl, { method: 'HEAD' })
    
    if (!response.ok) {
      return {
        valid: false,
        error: `Unable to access audio file: ${response.status} ${response.statusText}`
      }
    }

    const contentLength = response.headers.get('content-length')
    const contentType = response.headers.get('content-type')
    
    // Check file size (max 100MB)
    const fileSize = contentLength ? parseInt(contentLength) : 0
    const maxSize = 100 * 1024 * 1024 // 100MB
    
    if (fileSize > maxSize) {
      return {
        valid: false,
        error: `File too large: ${Math.round(fileSize / 1024 / 1024)}MB. Maximum allowed: 100MB`
      }
    }

    // Check content type
    const validContentTypes = [
      'audio/mpeg',
      'audio/wav',
      'audio/wave',
      'audio/x-wav',
      'audio/mp4',
      'audio/m4a',
      'audio/aac',
      'audio/ogg',
      'audio/flac'
    ]

    if (contentType && !validContentTypes.some(type => contentType.includes(type))) {
      return {
        valid: false,
        error: `Unsupported audio format: ${contentType}`
      }
    }

    // Estimate duration based on file size and format (rough estimate)
    let estimatedDuration = 0
    if (fileSize > 0) {
      // Rough estimate: 1MB ≈ 60 seconds for MP3 at 128kbps
      estimatedDuration = Math.round((fileSize / 1024 / 1024) * 60)
    }

    // Determine format from content type or URL
    let format = 'unknown'
    if (contentType) {
      if (contentType.includes('mpeg') || contentType.includes('mp3')) format = 'mp3'
      else if (contentType.includes('wav')) format = 'wav'
      else if (contentType.includes('m4a') || contentType.includes('mp4')) format = 'm4a'
      else if (contentType.includes('aac')) format = 'aac'
      else if (contentType.includes('ogg')) format = 'ogg'
      else if (contentType.includes('flac')) format = 'flac'
    }

    return {
      valid: true,
      duration: estimatedDuration,
      fileSize,
      format
    }

  } catch (error) {
    return {
      valid: false,
      error: `File validation failed: ${error.message}`
    }
  }
}

async function storeAudioFile(supabaseClient: any, callId: string, audioUrl: string): Promise<string> {
  try {
    // Download the audio file
    const response = await fetch(audioUrl)
    if (!response.ok) {
      throw new Error(`Failed to download audio file: ${response.status}`)
    }

    const audioBuffer = await response.arrayBuffer()
    const audioBlob = new Uint8Array(audioBuffer)

    // Determine file extension
    const urlObj = new URL(audioUrl)
    const pathname = urlObj.pathname
    const extension = pathname.split('.').pop()?.toLowerCase() || 'mp3'
    
    const fileName = `${callId}.${extension}`
    const filePath = `calls/${callId}/${fileName}`

    // Upload to Supabase Storage
    const { data, error } = await supabaseClient.storage
      .from('audio-files')
      .upload(filePath, audioBlob, {
        contentType: `audio/${extension}`,
        upsert: true
      })

    if (error) {
      throw error
    }

    // Get public URL
    const { data: publicUrlData } = supabaseClient.storage
      .from('audio-files')
      .getPublicUrl(filePath)

    return publicUrlData.publicUrl

  } catch (error) {
    console.error('Error storing audio file:', error)
    // If storage fails, return original URL as fallback
    return audioUrl
  }
}