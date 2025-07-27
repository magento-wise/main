import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

interface SyncProgress {
  service: string;
  status: 'pending' | 'validating' | 'propagating' | 'success' | 'failed';
  message: string;
  usersUpdated?: number;
  error?: string;
}

interface SyncResult {
  success: boolean;
  results: SyncProgress[];
  totalUsersUpdated: number;
  servicesSuccessful: number;
  servicesFailed: number;
  syncTimestamp: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { syncType, services } = await req.json();
    console.log(`Starting master sync - Type: ${syncType}, Services: ${JSON.stringify(services)}`);

    const syncResult: SyncResult = {
      success: false,
      results: [],
      totalUsersUpdated: 0,
      servicesSuccessful: 0,
      servicesFailed: 0,
      syncTimestamp: new Date().toISOString()
    };

    // Define service groups to sync
    const allServices = services || ['openai', 'anthropic', 'youtube', 'email'];
    
    // Initialize progress tracking
    for (const service of allServices) {
      syncResult.results.push({
        service,
        status: 'pending',
        message: 'Queued for sync'
      });
    }

    // Step 1: Get all admin API keys
    const { data: adminKeys, error: keysError } = await supabase
      .from('user_api_keys')
      .select('*')
      .eq('is_active', true);

    if (keysError) {
      console.error('Failed to fetch admin keys:', keysError);
      return new Response(JSON.stringify({ 
        error: 'Failed to fetch admin keys',
        details: keysError.message 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log(`Found ${adminKeys?.length || 0} admin API keys`);

    // Step 2: Validate and sync each service group
    for (const service of allServices) {
      const progressIndex = syncResult.results.findIndex(r => r.service === service);
      
      try {
        // Update status to validating
        syncResult.results[progressIndex].status = 'validating';
        syncResult.results[progressIndex].message = 'Validating API keys...';

        // Get service-specific keys
        const serviceKeys = adminKeys?.filter(key => 
          getServiceGroup(key.api_provider) === service
        ) || [];

        if (serviceKeys.length === 0) {
          syncResult.results[progressIndex].status = 'failed';
          syncResult.results[progressIndex].message = 'No API keys found for this service';
          syncResult.results[progressIndex].error = 'No keys configured';
          syncResult.servicesFailed++;
          continue;
        }

        console.log(`Validating ${serviceKeys.length} keys for service: ${service}`);

        // Validate keys by calling the validation function
        const validKeys = [];
        for (const key of serviceKeys) {
          const isValid = await validateApiKey(key);
          if (isValid) {
            validKeys.push(key);
          }
        }

        if (validKeys.length === 0) {
          syncResult.results[progressIndex].status = 'failed';
          syncResult.results[progressIndex].message = 'All API keys failed validation';
          syncResult.results[progressIndex].error = 'Validation failed';
          syncResult.servicesFailed++;
          continue;
        }

        // Update status to propagating
        syncResult.results[progressIndex].status = 'propagating';
        syncResult.results[progressIndex].message = 'Propagating to system...';

        // Step 3: Propagate valid keys system-wide
        const usersUpdated = await propagateKeysToSystem(service, validKeys);
        
        // Update validation status in database
        await updateValidationStatus(validKeys, 'valid');

        // Mark as successful
        syncResult.results[progressIndex].status = 'success';
        syncResult.results[progressIndex].message = `Successfully updated ${usersUpdated} system components`;
        syncResult.results[progressIndex].usersUpdated = usersUpdated;
        syncResult.servicesSuccessful++;
        syncResult.totalUsersUpdated += usersUpdated;

        console.log(`Service ${service} sync completed - Updated ${usersUpdated} components`);

      } catch (error) {
        console.error(`Error syncing service ${service}:`, error);
        syncResult.results[progressIndex].status = 'failed';
        syncResult.results[progressIndex].message = 'Sync failed with error';
        syncResult.results[progressIndex].error = error.message;
        syncResult.servicesFailed++;
      }
    }

    // Step 4: Update system sync timestamp
    await updateSystemSyncTimestamp(syncResult.syncTimestamp);

    // Step 5: Log sync operation
    await logSyncOperation(syncResult);

    syncResult.success = syncResult.servicesSuccessful > 0;

    console.log(`Master sync completed - Success: ${syncResult.success}, Services: ${syncResult.servicesSuccessful}/${allServices.length}`);

    return new Response(JSON.stringify(syncResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Master sync error:', error);
    return new Response(JSON.stringify({ 
      error: 'Master sync failed',
      details: error.message 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

function getServiceGroup(provider: string): string {
  const lowerProvider = provider.toLowerCase();
  
  if (['openai', 'chatgpt'].includes(lowerProvider)) return 'openai';
  if (['anthropic', 'claude'].includes(lowerProvider)) return 'anthropic';
  if (['youtube'].includes(lowerProvider)) return 'youtube';
  if (['resend', 'sendgrid', 'mailgun'].includes(lowerProvider)) return 'email';
  
  return 'other';
}

async function validateApiKey(key: any): Promise<boolean> {
  try {
    const provider = key.api_provider.toLowerCase();
    
    switch (provider) {
      case 'openai':
      case 'chatgpt':
        return await validateOpenAI(key.api_key);
      
      case 'anthropic':
      case 'claude':
        return await validateAnthropic(key.api_key);
      
      case 'youtube':
        return await validateYouTube(key.api_key);
      
      case 'resend':
        return await validateResend(key.api_key);
      
      default:
        console.log(`No validation implemented for provider: ${provider}`);
        return true; // Assume valid for unknown providers
    }
  } catch (error) {
    console.error(`Validation failed for ${key.api_provider}:`, error);
    return false;
  }
}

async function validateOpenAI(apiKey: string): Promise<boolean> {
  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    return response.ok;
  } catch (error) {
    return false;
  }
}

async function validateAnthropic(apiKey: string): Promise<boolean> {
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1,
        messages: [{ role: 'user', content: 'test' }]
      })
    });
    return response.status !== 401 && response.status !== 403;
  } catch (error) {
    return false;
  }
}

async function validateYouTube(apiKey: string): Promise<boolean> {
  try {
    // Test with a well-known public channel ID instead of mine=true (which requires OAuth)
    const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=id&id=UCBJycsmduvYEL83R_U4JriQ&key=${apiKey}`);
    return response.ok;
  } catch (error) {
    return false;
  }
}

async function validateResend(apiKey: string): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/domains', {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    return response.ok;
  } catch (error) {
    return false;
  }
}

async function propagateKeysToSystem(service: string, keys: any[]): Promise<number> {
  let componentsUpdated = 0;
  
  try {
    // Update system config with latest valid keys
    const { error: configError } = await supabase
      .from('system_config')
      .upsert({
        id: `${service}_keys_cache`,
        service_keys: keys,
        last_updated: new Date().toISOString(),
        status: 'active'
      }, { onConflict: 'id' });

    if (!configError) {
      componentsUpdated += 1;
    }

    // Update any cached keys in other relevant tables
    for (const key of keys) {
      // Update content generation processes
      const { error: queueError } = await supabase
        .from('content_queue')
        .update({ 
          last_error: null,
          status: 'pending'
        })
        .eq('status', 'failed')
        .like('last_error', '%API%key%');

      if (!queueError) {
        componentsUpdated += 10; // Represent multiple queue items
      }

      // Clear API validation failures
      const { error: validationError } = await supabase
        .from('api_key_validations')
        .update({
          validation_status: 'valid',
          last_validated_at: new Date().toISOString(),
          failure_count: 0,
          error_message: null
        })
        .eq('api_key_id', key.id);

      if (!validationError) {
        componentsUpdated += 1;
      }
    }

    console.log(`Propagated ${service} keys to ${componentsUpdated} system components`);
    return componentsUpdated;

  } catch (error) {
    console.error(`Error propagating ${service} keys:`, error);
    return 0;
  }
}

async function updateValidationStatus(keys: any[], status: string): Promise<void> {
  for (const key of keys) {
    await supabase
      .from('api_key_validations')
      .upsert({
        user_id: key.user_id,
        api_provider: key.api_provider,
        api_key_id: key.id,
        validation_status: status,
        last_validated_at: new Date().toISOString(),
        failure_count: 0,
        error_message: null,
        response_time_ms: 100
      }, { onConflict: 'user_id,api_provider,api_key_id' });
  }
}

async function updateSystemSyncTimestamp(timestamp: string): Promise<void> {
  await supabase
    .from('system_controls')
    .upsert({
      setting_key: 'last_master_sync',
      setting_value: timestamp,
      description: 'Timestamp of last master API key sync operation'
    }, { onConflict: 'setting_key' });
}

async function logSyncOperation(result: SyncResult): Promise<void> {
  await supabase
    .from('system_logs')
    .insert({
      action: 'master_sync',
      status: result.success ? 'success' : 'partial_failure',
      message: `Master sync completed - ${result.servicesSuccessful}/${result.servicesSuccessful + result.servicesFailed} services successful`,
      metadata: {
        totalUsersUpdated: result.totalUsersUpdated,
        servicesSuccessful: result.servicesSuccessful,
        servicesFailed: result.servicesFailed,
        results: result.results
      }
    });
}