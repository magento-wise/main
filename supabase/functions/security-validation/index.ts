import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
)

interface SecurityValidationRequest {
  operation: string
  input?: string
  metadata?: Record<string, any>
}

interface SecurityValidationResponse {
  valid: boolean
  errors: string[]
  warnings: string[]
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  action: 'allow' | 'block' | 'monitor'
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { operation, input, metadata }: SecurityValidationRequest = await req.json()

    // Get user info from JWT token
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: userError } = await supabase.auth.getUser(token)
    
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check rate limiting using database function
    const { data: rateLimitOk, error: rateLimitError } = await supabase
      .rpc('check_rate_limit', {
        p_user_id: user.id,
        p_ip_address: null, // IP not available in edge function context
        p_operation: operation,
        p_limit: 100, // Default limit
        p_window_minutes: 60
      })

    if (rateLimitError) {
      console.error('Rate limit check failed:', rateLimitError)
      // Continue with validation but log the error
    }

    if (!rateLimitOk) {
      return new Response(
        JSON.stringify({
          valid: false,
          errors: ['Rate limit exceeded'],
          warnings: [],
          riskLevel: 'high',
          action: 'block'
        } as SecurityValidationResponse),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Perform security validation based on operation type
    const validationResult = await performSecurityValidation(operation, input, metadata, user.id)

    // Log the validation result for auditing
    try {
      await supabase.rpc('log_audit_action', {
        p_action: `security_validation_${operation}`,
        p_table_name: 'security',
        p_record_id: user.id,
        p_old_values: null,
        p_new_values: {
          operation,
          input: input ? '[REDACTED]' : null,
          result: validationResult,
          timestamp: new Date().toISOString()
        }
      })
    } catch (auditError) {
      console.error('Audit logging failed:', auditError)
    }

    return new Response(
      JSON.stringify(validationResult),
      { 
        status: validationResult.action === 'block' ? 403 : 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Security validation error:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Security validation failed',
        details: error.message 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

async function performSecurityValidation(
  operation: string, 
  input?: string, 
  metadata?: Record<string, any>,
  userId?: string
): Promise<SecurityValidationResponse> {
  const errors: string[] = []
  const warnings: string[] = []
  let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low'
  let action: 'allow' | 'block' | 'monitor' = 'allow'

  // Input sanitization checks
  if (input) {
    // Check for potential XSS
    if (/<script|javascript:|on\w+=/i.test(input)) {
      errors.push('Potential XSS detected in input')
      riskLevel = 'critical'
      action = 'block'
    }

    // Check for SQL injection patterns
    if (/union\s+select|drop\s+table|delete\s+from|insert\s+into/i.test(input)) {
      errors.push('Potential SQL injection detected in input')
      riskLevel = 'critical'
      action = 'block'
    }

    // Check for excessive length
    if (input.length > 10000) {
      warnings.push('Input length exceeds recommended limit')
      riskLevel = 'medium'
      action = 'monitor'
    }

    // Check for suspicious patterns
    if (/\.\.\/|\.\.\\|\/etc\/|\\windows\\/i.test(input)) {
      errors.push('Potential path traversal detected')
      riskLevel = 'high'
      action = 'block'
    }
  }

  // Operation-specific validation
  switch (operation) {
    case 'api_key_validation':
      if (!input || input.length < 10) {
        errors.push('Invalid API key format')
        riskLevel = 'medium'
        action = 'block'
      }
      break

    case 'file_upload':
      if (metadata?.fileSize && metadata.fileSize > 50 * 1024 * 1024) { // 50MB limit
        errors.push('File size exceeds limit')
        riskLevel = 'medium'
        action = 'block'
      }
      
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'text/plain', 'application/pdf']
      if (metadata?.fileType && !allowedTypes.includes(metadata.fileType)) {
        warnings.push('Uncommon file type detected')
        riskLevel = 'medium'
        action = 'monitor'
      }
      break

    case 'user_data_access':
      // Check if user is accessing their own data
      if (metadata?.targetUserId && metadata.targetUserId !== userId) {
        // Verify if user has permission to access other user's data
        errors.push('Unauthorized data access attempt')
        riskLevel = 'high'
        action = 'block'
      }
      break

    case 'admin_operation':
      // Verify admin privileges
      if (!metadata?.hasAdminPrivileges) {
        errors.push('Admin operation attempted without privileges')
        riskLevel = 'critical'
        action = 'block'
      }
      break

    default:
      warnings.push(`Unknown operation type: ${operation}`)
      riskLevel = 'medium'
      action = 'monitor'
  }

  // Determine final action based on highest risk found
  if (errors.length > 0 && riskLevel === 'critical') {
    action = 'block'
  } else if (errors.length > 0) {
    action = 'block'
  } else if (warnings.length > 0) {
    action = 'monitor'
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    riskLevel,
    action
  }
}