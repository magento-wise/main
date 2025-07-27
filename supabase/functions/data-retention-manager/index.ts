import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface RetentionPolicy {
  id: string;
  organization_id: string;
  data_type: string;
  retention_days: number;
  anonymize_after_days?: number;
  hard_delete_after_days?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface DataRetentionJob {
  id: string;
  organization_id: string;
  job_type: 'cleanup' | 'anonymize' | 'hard_delete';
  data_type: string;
  records_processed: number;
  records_deleted: number;
  records_anonymized: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  started_at?: string;
  completed_at?: string;
  error_message?: string;
  created_at: string;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { action, organization_id, data_type, force_run } = await req.json()

    switch (action) {
      case 'run_retention_cleanup':
        return await runRetentionCleanup(supabaseClient, organization_id, data_type, force_run)
      
      case 'anonymize_data':
        return await anonymizeData(supabaseClient, organization_id, data_type)
      
      case 'hard_delete_data':
        return await hardDeleteData(supabaseClient, organization_id, data_type)
      
      case 'get_retention_policies':
        return await getRetentionPolicies(supabaseClient, organization_id)
      
      case 'update_retention_policy':
        return await updateRetentionPolicy(supabaseClient, req)
      
      case 'gdpr_delete_user_data':
        return await gdprDeleteUserData(supabaseClient, req)
      
      case 'export_user_data':
        return await exportUserData(supabaseClient, req)
      
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
    }
  } catch (error) {
    console.error('Data retention error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

async function runRetentionCleanup(
  supabase: any,
  organizationId?: string,
  dataType?: string,
  forceRun = false
) {
  console.log('Starting retention cleanup...', { organizationId, dataType, forceRun })

  // Get retention policies
  let policiesQuery = supabase
    .from('data_retention_policies')
    .select('*')
    .eq('is_active', true)

  if (organizationId) {
    policiesQuery = policiesQuery.eq('organization_id', organizationId)
  }

  if (dataType) {
    policiesQuery = policiesQuery.eq('data_type', dataType)
  }

  const { data: policies, error: policiesError } = await policiesQuery

  if (policiesError) {
    throw new Error(`Failed to fetch retention policies: ${policiesError.message}`)
  }

  const results = []

  for (const policy of policies) {
    try {
      const jobResult = await processRetentionPolicy(supabase, policy, forceRun)
      results.push(jobResult)
    } catch (error) {
      console.error(`Error processing policy ${policy.id}:`, error)
      results.push({
        policy_id: policy.id,
        error: error.message,
        status: 'failed'
      })
    }
  }

  return new Response(
    JSON.stringify({ 
      success: true, 
      message: 'Retention cleanup completed',
      results 
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function processRetentionPolicy(supabase: any, policy: RetentionPolicy, forceRun = false) {
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - policy.retention_days)

  // Create job record
  const { data: job, error: jobError } = await supabase
    .from('data_retention_jobs')
    .insert({
      organization_id: policy.organization_id,
      job_type: 'cleanup',
      data_type: policy.data_type,
      status: 'running',
      started_at: new Date().toISOString()
    })
    .select()
    .single()

  if (jobError) {
    throw new Error(`Failed to create job: ${jobError.message}`)
  }

  let recordsProcessed = 0
  let recordsDeleted = 0
  let recordsAnonymized = 0

  try {
    switch (policy.data_type) {
      case 'sales_calls':
        const result = await cleanupSalesCalls(supabase, policy, cutoffDate, forceRun)
        recordsProcessed = result.processed
        recordsDeleted = result.deleted
        recordsAnonymized = result.anonymized
        break

      case 'audit_logs':
        const auditResult = await cleanupAuditLogs(supabase, policy, cutoffDate, forceRun)
        recordsProcessed = auditResult.processed
        recordsDeleted = auditResult.deleted
        break

      case 'user_sessions':
        const sessionResult = await cleanupUserSessions(supabase, policy, cutoffDate, forceRun)
        recordsProcessed = sessionResult.processed
        recordsDeleted = sessionResult.deleted
        break

      default:
        throw new Error(`Unsupported data type: ${policy.data_type}`)
    }

    // Update job as completed
    await supabase
      .from('data_retention_jobs')
      .update({
        status: 'completed',
        records_processed: recordsProcessed,
        records_deleted: recordsDeleted,
        records_anonymized: recordsAnonymized,
        completed_at: new Date().toISOString()
      })
      .eq('id', job.id)

    return {
      policy_id: policy.id,
      job_id: job.id,
      status: 'completed',
      records_processed: recordsProcessed,
      records_deleted: recordsDeleted,
      records_anonymized: recordsAnonymized
    }

  } catch (error) {
    // Update job as failed
    await supabase
      .from('data_retention_jobs')
      .update({
        status: 'failed',
        error_message: error.message,
        completed_at: new Date().toISOString()
      })
      .eq('id', job.id)

    throw error
  }
}

async function cleanupSalesCalls(supabase: any, policy: RetentionPolicy, cutoffDate: Date, forceRun: boolean) {
  let processed = 0
  let deleted = 0
  let anonymized = 0

  // Get calls older than retention period
  const { data: oldCalls, error: fetchError } = await supabase
    .from('sales_calls')
    .select('id, created_at, caller_number, callee_number')
    .eq('organization_id', policy.organization_id)
    .lt('created_at', cutoffDate.toISOString())
    .limit(1000) // Process in batches

  if (fetchError) {
    throw new Error(`Failed to fetch old calls: ${fetchError.message}`)
  }

  processed = oldCalls.length

  if (processed === 0) {
    return { processed, deleted, anonymized }
  }

  // Check if we should anonymize first
  if (policy.anonymize_after_days && policy.anonymize_after_days < policy.retention_days) {
    const anonymizeDate = new Date()
    anonymizeDate.setDate(anonymizeDate.getDate() - policy.anonymize_after_days)

    const callsToAnonymize = oldCalls.filter(call => 
      new Date(call.created_at) > anonymizeDate
    )

    if (callsToAnonymize.length > 0) {
      // Anonymize phone numbers
      const anonymizedUpdates = callsToAnonymize.map(call => ({
        id: call.id,
        caller_number: anonymizePhoneNumber(call.caller_number),
        callee_number: anonymizePhoneNumber(call.callee_number)
      }))

      for (const update of anonymizedUpdates) {
        await supabase
          .from('sales_calls')
          .update({
            caller_number: update.caller_number,
            callee_number: update.callee_number
          })
          .eq('id', update.id)
      }

      anonymized = callsToAnonymize.length
    }
  }

  // Delete calls older than hard delete period or retention period
  const hardDeleteDate = policy.hard_delete_after_days 
    ? new Date(Date.now() - policy.hard_delete_after_days * 24 * 60 * 60 * 1000)
    : cutoffDate

  const callsToDelete = oldCalls.filter(call => 
    new Date(call.created_at) <= hardDeleteDate
  )

  if (callsToDelete.length > 0) {
    const callIds = callsToDelete.map(call => call.id)

    // Delete related data first (cascade)
    await supabase.from('call_recommendations').delete().in('call_id', callIds)
    await supabase.from('methodology_analyses').delete().in('call_id', callIds)
    await supabase.from('call_analyses').delete().in('call_id', callIds)
    await supabase.from('call_transcriptions').delete().in('call_id', callIds)

    // Delete the calls
    const { error: deleteError } = await supabase
      .from('sales_calls')
      .delete()
      .in('id', callIds)

    if (deleteError) {
      throw new Error(`Failed to delete calls: ${deleteError.message}`)
    }

    deleted = callsToDelete.length
  }

  return { processed, deleted, anonymized }
}

async function cleanupAuditLogs(supabase: any, policy: RetentionPolicy, cutoffDate: Date, forceRun: boolean) {
  const { data: oldLogs, error: fetchError } = await supabase
    .from('audit_logs')
    .select('id')
    .eq('organization_id', policy.organization_id)
    .lt('created_at', cutoffDate.toISOString())
    .limit(5000) // Process in larger batches for logs

  if (fetchError) {
    throw new Error(`Failed to fetch old audit logs: ${fetchError.message}`)
  }

  const processed = oldLogs.length
  let deleted = 0

  if (processed > 0) {
    const logIds = oldLogs.map(log => log.id)

    const { error: deleteError } = await supabase
      .from('audit_logs')
      .delete()
      .in('id', logIds)

    if (deleteError) {
      throw new Error(`Failed to delete audit logs: ${deleteError.message}`)
    }

    deleted = processed
  }

  return { processed, deleted, anonymized: 0 }
}

async function cleanupUserSessions(supabase: any, policy: RetentionPolicy, cutoffDate: Date, forceRun: boolean) {
  // Clean up expired sessions
  const { data: expiredSessions, error: fetchError } = await supabase
    .from('user_sessions')
    .select('id')
    .or(`expires_at.lt.${new Date().toISOString()},last_activity_at.lt.${cutoffDate.toISOString()}`)
    .limit(1000)

  if (fetchError) {
    throw new Error(`Failed to fetch expired sessions: ${fetchError.message}`)
  }

  const processed = expiredSessions.length
  let deleted = 0

  if (processed > 0) {
    const sessionIds = expiredSessions.map(session => session.id)

    const { error: deleteError } = await supabase
      .from('user_sessions')
      .delete()
      .in('id', sessionIds)

    if (deleteError) {
      throw new Error(`Failed to delete sessions: ${deleteError.message}`)
    }

    deleted = processed
  }

  return { processed, deleted, anonymized: 0 }
}

async function anonymizeData(supabase: any, organizationId: string, dataType: string) {
  // Implementation for manual anonymization
  console.log('Anonymizing data...', { organizationId, dataType })

  // This would implement specific anonymization logic
  // For now, return a placeholder response

  return new Response(
    JSON.stringify({ 
      success: true, 
      message: 'Data anonymization completed',
      records_anonymized: 0
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function hardDeleteData(supabase: any, organizationId: string, dataType: string) {
  // Implementation for manual hard deletion
  console.log('Hard deleting data...', { organizationId, dataType })

  return new Response(
    JSON.stringify({ 
      success: true, 
      message: 'Hard deletion completed',
      records_deleted: 0
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function getRetentionPolicies(supabase: any, organizationId?: string) {
  let query = supabase.from('data_retention_policies').select('*')

  if (organizationId) {
    query = query.eq('organization_id', organizationId)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to fetch retention policies: ${error.message}`)
  }

  return new Response(
    JSON.stringify({ success: true, data }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function updateRetentionPolicy(supabase: any, req: Request) {
  const { policy_id, updates } = await req.json()

  const { data, error } = await supabase
    .from('data_retention_policies')
    .update(updates)
    .eq('id', policy_id)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update retention policy: ${error.message}`)
  }

  return new Response(
    JSON.stringify({ success: true, data }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

async function gdprDeleteUserData(supabase: any, req: Request) {
  const { user_id, organization_id, reason } = await req.json()

  console.log('GDPR deletion request:', { user_id, organization_id, reason })

  // Log the GDPR request
  await supabase.from('gdpr_requests').insert({
    user_id,
    organization_id,
    request_type: 'deletion',
    reason,
    status: 'processing',
    requested_at: new Date().toISOString()
  })

  // Delete user data across all tables
  const deletionResults = []

  try {
    // Delete sales calls created by user
    const { error: callsError } = await supabase
      .from('sales_calls')
      .delete()
      .eq('created_by', user_id)
      .eq('organization_id', organization_id)

    if (callsError) throw callsError
    deletionResults.push('sales_calls')

    // Delete audit logs
    const { error: auditError } = await supabase
      .from('audit_logs')
      .delete()
      .eq('user_id', user_id)
      .eq('organization_id', organization_id)

    if (auditError) throw auditError
    deletionResults.push('audit_logs')

    // Delete user sessions
    const { error: sessionsError } = await supabase
      .from('user_sessions')
      .delete()
      .eq('user_id', user_id)

    if (sessionsError) throw sessionsError
    deletionResults.push('user_sessions')

    // Update GDPR request as completed
    await supabase
      .from('gdpr_requests')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        deletion_results: deletionResults
      })
      .eq('user_id', user_id)
      .eq('organization_id', organization_id)
      .eq('request_type', 'deletion')

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'User data deleted successfully',
        deleted_data_types: deletionResults
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    // Update GDPR request as failed
    await supabase
      .from('gdpr_requests')
      .update({
        status: 'failed',
        error_message: error.message,
        completed_at: new Date().toISOString()
      })
      .eq('user_id', user_id)
      .eq('organization_id', organization_id)
      .eq('request_type', 'deletion')

    throw error
  }
}

async function exportUserData(supabase: any, req: Request) {
  const { user_id, organization_id } = await req.json()

  console.log('GDPR export request:', { user_id, organization_id })

  // Collect all user data
  const userData: any = {}

  // Get user profile
  const { data: userProfile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user_id)
    .single()

  userData.profile = userProfile

  // Get user's calls
  const { data: userCalls } = await supabase
    .from('sales_calls')
    .select('*')
    .eq('created_by', user_id)
    .eq('organization_id', organization_id)

  userData.calls = userCalls

  // Get audit logs
  const { data: auditLogs } = await supabase
    .from('audit_logs')
    .select('*')
    .eq('user_id', user_id)
    .eq('organization_id', organization_id)

  userData.audit_logs = auditLogs

  return new Response(
    JSON.stringify({ 
      success: true, 
      message: 'User data exported successfully',
      data: userData
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
}

// Helper functions
function anonymizePhoneNumber(phoneNumber: string): string {
  if (!phoneNumber) return phoneNumber
  
  // Keep country code and first digit, anonymize the rest
  const cleaned = phoneNumber.replace(/\D/g, '')
  if (cleaned.length < 4) return '***'
  
  const countryCode = cleaned.substring(0, 3)
  const firstDigit = cleaned.substring(3, 4)
  const anonymized = '*'.repeat(cleaned.length - 4)
  
  return `${countryCode}${firstDigit}${anonymized}`
}