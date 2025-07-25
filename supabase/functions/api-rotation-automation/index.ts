import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface RotationConfig {
  enabled: boolean;
  time_based_rotation_minutes: number;
  quota_threshold_percentage: number;
  request_count_threshold: number;
  error_threshold: number;
  auto_recovery_enabled: boolean;
  load_balancing_enabled: boolean;
  rotation_strategy: 'round_robin' | 'least_used' | 'random';
}

interface ApiKey {
  id: string;
  api_key: string;
  provider: string;
  status: string;
  daily_quota_used: number;
  daily_quota_limit: number;
  error_count: number;
  request_count: number;
  last_rotation_at: string;
  rotation_position: number;
  last_used_at: string;
  created_at: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  console.log('🚀 API Rotation Automation Service started');

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { operation } = await req.json();

    switch (operation) {
      case 'time_based_rotation':
        return await handleTimeBasedRotation(supabase);
      case 'quota_based_rotation':
        return await handleQuotaBasedRotation(supabase);
      case 'request_based_rotation':
        return await handleRequestBasedRotation(supabase);
      case 'auto_recovery':
        return await handleAutoRecovery(supabase);
      case 'get_rotation_status':
        return await getRotationStatus(supabase);
      case 'force_rotation':
        return await forceRotation(supabase);
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid operation' }),
          { status: 400, headers: corsHeaders }
        );
    }
  } catch (error) {
    console.error('❌ API Rotation Automation error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: corsHeaders }
    );
  }
});

async function getRotationConfig(supabase: any): Promise<RotationConfig> {
  const { data, error } = await supabase
    .from('rotation_config')
    .select('config_value')
    .eq('config_key', 'api_key_rotation')
    .single();

  if (error) throw error;
  
  return data.config_value as RotationConfig;
}

async function getActiveApiKeys(supabase: any): Promise<ApiKey[]> {
  const { data, error } = await supabase
    .from('platform_api_keys')
    .select('*')
    .eq('provider', 'youtube')
    .eq('status', 'active')
    .order('rotation_position', { ascending: true });

  if (error) throw error;
  return data || [];
}

async function handleTimeBasedRotation(supabase: any) {
  console.log('⏰ Starting time-based rotation check...');
  
  const config = await getRotationConfig(supabase);
  if (!config.enabled) {
    return new Response(
      JSON.stringify({ message: 'Rotation is disabled', rotations: 0 }),
      { headers: corsHeaders }
    );
  }

  const apiKeys = await getActiveApiKeys(supabase);
  if (apiKeys.length < 2) {
    return new Response(
      JSON.stringify({ message: 'Need at least 2 active keys for rotation', rotations: 0 }),
      { headers: corsHeaders }
    );
  }

  const rotationThresholdMs = config.time_based_rotation_minutes * 60 * 1000;
  const now = new Date();
  let rotationsPerformed = 0;

  // Find keys that need time-based rotation
  for (const key of apiKeys) {
    const lastRotation = new Date(key.last_rotation_at);
    const timeSinceRotation = now.getTime() - lastRotation.getTime();

    if (timeSinceRotation >= rotationThresholdMs) {
      const nextKey = await getNextKeyInRotation(supabase, apiKeys, key);
      if (nextKey) {
        await performRotation(supabase, key.id, nextKey.id, 'time_based', 
          `Automatic rotation after ${config.time_based_rotation_minutes} minutes`);
        rotationsPerformed++;
        console.log(`🔄 Time-based rotation: ${key.id} → ${nextKey.id}`);
      }
    }
  }

  await logSystemHealth(supabase, 'time_based_rotation', {
    rotations_performed: rotationsPerformed,
    total_active_keys: apiKeys.length
  });

  return new Response(
    JSON.stringify({ 
      message: 'Time-based rotation check completed', 
      rotations: rotationsPerformed 
    }),
    { headers: corsHeaders }
  );
}

async function handleQuotaBasedRotation(supabase: any) {
  console.log('📊 Starting quota-based rotation check...');
  
  const config = await getRotationConfig(supabase);
  if (!config.enabled) {
    return new Response(
      JSON.stringify({ message: 'Rotation is disabled', rotations: 0 }),
      { headers: corsHeaders }
    );
  }

  const apiKeys = await getActiveApiKeys(supabase);
  let rotationsPerformed = 0;

  for (const key of apiKeys) {
    const quotaUsagePercentage = (key.daily_quota_used / key.daily_quota_limit) * 100;
    
    if (quotaUsagePercentage >= config.quota_threshold_percentage) {
      const nextKey = await getNextKeyInRotation(supabase, apiKeys, key);
      if (nextKey && nextKey.daily_quota_used < key.daily_quota_used) {
        await performRotation(supabase, key.id, nextKey.id, 'quota_based', 
          `Quota threshold reached: ${quotaUsagePercentage.toFixed(1)}%`);
        rotationsPerformed++;
        console.log(`📈 Quota-based rotation: ${key.id} → ${nextKey.id} (${quotaUsagePercentage.toFixed(1)}% usage)`);
      }
    }
  }

  return new Response(
    JSON.stringify({ 
      message: 'Quota-based rotation check completed', 
      rotations: rotationsPerformed 
    }),
    { headers: corsHeaders }
  );
}

async function handleRequestBasedRotation(supabase: any) {
  console.log('🔢 Starting request-based rotation check...');
  
  const config = await getRotationConfig(supabase);
  if (!config.enabled) {
    return new Response(
      JSON.stringify({ message: 'Rotation is disabled', rotations: 0 }),
      { headers: corsHeaders }
    );
  }

  const apiKeys = await getActiveApiKeys(supabase);
  let rotationsPerformed = 0;

  for (const key of apiKeys) {
    if (key.request_count >= config.request_count_threshold) {
      const nextKey = await getNextKeyInRotation(supabase, apiKeys, key);
      if (nextKey) {
        await performRotation(supabase, key.id, nextKey.id, 'request_based', 
          `Request threshold reached: ${key.request_count} requests`);
        
        // Reset request count for the rotated-out key
        await supabase
          .from('platform_api_keys')
          .update({ request_count: 0 })
          .eq('id', key.id);
          
        rotationsPerformed++;
        console.log(`🔢 Request-based rotation: ${key.id} → ${nextKey.id} (${key.request_count} requests)`);
      }
    }
  }

  return new Response(
    JSON.stringify({ 
      message: 'Request-based rotation check completed', 
      rotations: rotationsPerformed 
    }),
    { headers: corsHeaders }
  );
}

async function handleAutoRecovery(supabase: any) {
  console.log('🏥 Starting auto-recovery check...');
  
  const config = await getRotationConfig(supabase);
  if (!config.auto_recovery_enabled) {
    return new Response(
      JSON.stringify({ message: 'Auto-recovery is disabled', recoveries: 0 }),
      { headers: corsHeaders }
    );
  }

  // Get disabled/error keys that might be recoverable
  const { data: disabledKeys, error } = await supabase
    .from('platform_api_keys')
    .select('*')
    .eq('provider', 'youtube')
    .in('status', ['disabled', 'error'])
    .lt('error_count', config.error_threshold);

  if (error) throw error;

  let recoveriesPerformed = 0;
  const now = new Date();

  for (const key of disabledKeys || []) {
    // Check if enough time has passed since last error (cooldown period)
    const lastUsed = new Date(key.last_used_at || key.created_at);
    const hoursSinceLastUse = (now.getTime() - lastUsed.getTime()) / (1000 * 60 * 60);
    
    if (hoursSinceLastUse >= 24) { // 24-hour cooldown
      // Test the key before reactivating
      const isKeyValid = await testApiKey(key.api_key);
      
      if (isKeyValid) {
        await supabase
          .from('platform_api_keys')
          .update({ 
            status: 'active',
            error_count: 0,
            daily_quota_used: 0,
            last_rotation_at: now.toISOString()
          })
          .eq('id', key.id);
          
        await logRotation(supabase, null, key.id, 'auto_recovery', 
          `Key recovered after ${hoursSinceLastUse.toFixed(1)} hours cooldown`);
          
        recoveriesPerformed++;
        console.log(`🏥 Auto-recovery: Key ${key.id} reactivated`);
      }
    }
  }

  return new Response(
    JSON.stringify({ 
      message: 'Auto-recovery check completed', 
      recoveries: recoveriesPerformed 
    }),
    { headers: corsHeaders }
  );
}

async function getNextKeyInRotation(supabase: any, allKeys: ApiKey[], currentKey: ApiKey): Promise<ApiKey | null> {
  const config = await getRotationConfig(supabase);
  
  // Filter out the current key and get available keys
  const availableKeys = allKeys.filter(key => 
    key.id !== currentKey.id && 
    key.status === 'active' &&
    key.error_count < config.error_threshold
  );

  if (availableKeys.length === 0) return null;

  switch (config.rotation_strategy) {
    case 'round_robin':
      // Find the key with the next rotation position
      const nextPosition = (currentKey.rotation_position + 1) % allKeys.length;
      return availableKeys.find(key => key.rotation_position === nextPosition) || availableKeys[0];
      
    case 'least_used':
      // Find the key with the lowest quota usage
      return availableKeys.reduce((least, current) => 
        current.daily_quota_used < least.daily_quota_used ? current : least
      );
      
    case 'random':
      return availableKeys[Math.floor(Math.random() * availableKeys.length)];
      
    default:
      return availableKeys[0];
  }
}

async function performRotation(supabase: any, fromKeyId: string, toKeyId: string, rotationType: string, reason: string) {
  const now = new Date().toISOString();
  
  // Update rotation timestamps
  await supabase
    .from('platform_api_keys')
    .update({ last_rotation_at: now })
    .eq('id', toKeyId);

  // Log the rotation
  await logRotation(supabase, fromKeyId, toKeyId, rotationType, reason);
}

async function logRotation(supabase: any, fromKeyId: string | null, toKeyId: string, rotationType: string, reason: string) {
  await supabase
    .from('api_key_rotation_log')
    .insert({
      rotation_type: rotationType,
      from_key_id: fromKeyId,
      to_key_id: toKeyId,
      reason: reason,
      rotation_completed_at: new Date().toISOString(),
      success: true
    });
}

async function testApiKey(apiKey: string): Promise<boolean> {
  try {
    // Use a proper YouTube API endpoint that won't cause parameter errors
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=id&mine=true&key=${apiKey}`
    );
    
    // Only consider authentication and quota errors as real failures
    if (response.status === 401 || 
        (response.status === 403 && response.text().then(text => 
          text.includes('API key not valid') || text.includes('quotaExceeded')
        ))) {
      return false;
    }
    
    // For other errors (400, 500, etc.) or success, consider key valid
    return response.status === 200 || response.status === 400;
  } catch {
    // Network errors - don't mark key as failed
    return true;
  }
}

async function logSystemHealth(supabase: any, checkType: string, details: any) {
  await supabase
    .from('system_health_checks')
    .insert({
      check_type: checkType,
      status: 'healthy',
      details: details,
      recommendations: []
    });
}

async function getRotationStatus(supabase: any) {
  console.log('📊 Getting rotation status...');
  
  const apiKeys = await getActiveApiKeys(supabase);
  
  // Get recent rotation logs
  const { data: recentRotations } = await supabase
    .from('api_key_rotation_log')
    .select('*')
    .gte('rotation_triggered_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    .order('rotation_triggered_at', { ascending: false });

  const status = {
    total_keys: apiKeys.length,
    active_keys: apiKeys.filter(k => k.status === 'active').length,
    total_quota_used: apiKeys.reduce((sum, k) => sum + (k.daily_quota_used || 0), 0),
    total_quota_limit: apiKeys.reduce((sum, k) => sum + (k.daily_quota_limit || 0), 0),
    rotations_24h: recentRotations?.length || 0,
    last_rotation: recentRotations?.[0]?.rotation_triggered_at || null,
    system_health: 'healthy'
  };

  return new Response(
    JSON.stringify(status),
    { headers: corsHeaders }
  );
}

async function forceRotation(supabase: any) {
  console.log('🔄 Forcing rotation...');
  
  const apiKeys = await getActiveApiKeys(supabase);
  if (apiKeys.length < 2) {
    return new Response(
      JSON.stringify({ error: 'Need at least 2 active keys for rotation' }),
      { status: 400, headers: corsHeaders }
    );
  }

  // Force rotate the first key to the next one
  const currentKey = apiKeys[0];
  const nextKey = await getNextKeyInRotation(supabase, apiKeys, currentKey);
  
  if (nextKey) {
    await performRotation(supabase, currentKey.id, nextKey.id, 'manual', 'Force rotation triggered');
    return new Response(
      JSON.stringify({ 
        message: 'Force rotation completed',
        from_key: currentKey.id,
        to_key: nextKey.id
      }),
      { headers: corsHeaders }
    );
  }

  return new Response(
    JSON.stringify({ error: 'No suitable key found for rotation' }),
    { status: 400, headers: corsHeaders }
  );
}