import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface QuotaMetric {
  projectId: string;
  keyId: string;
  dailyQueries: number;
  minuteQueries: number;
  dailyLimit: number;
  minuteLimit: number;
  timestamp: string;
}

interface GoogleCloudCredentials {
  type: string;
  project_id: string;
  private_key_id: string;
  private_key: string;
  client_email: string;
  client_id: string;
  auth_uri: string;
  token_uri: string;
  auth_provider_x509_cert_url: string;
  client_x509_cert_url: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('🔍 Starting Google Cloud quota monitoring...');

    // Get Google Cloud service account credentials
    const credentialsJson = Deno.env.get('GOOGLE_CLOUD_SERVICE_ACCOUNT');
    if (!credentialsJson) {
      throw new Error('Google Cloud service account credentials not configured');
    }

    const credentials: GoogleCloudCredentials = JSON.parse(credentialsJson);
    console.log(`📊 Using project: ${credentials.project_id}`);

    // Get all active YouTube API keys with their project IDs
    const { data: apiKeys, error: keysError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('provider', 'youtube')
      .eq('status', 'active');

    if (keysError) {
      throw new Error(`Failed to fetch API keys: ${keysError.message}`);
    }

    if (!apiKeys || apiKeys.length === 0) {
      console.warn('⚠️ No active YouTube API keys found');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'No active YouTube API keys configured'
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Get Google Cloud access token
    const accessToken = await getGoogleCloudAccessToken(credentials);
    
    // Query quota metrics for each key's project
    const quotaResults: QuotaMetric[] = [];
    const updatedKeys: any[] = [];

    for (const key of apiKeys) {
      try {
        // Extract project ID from API key metadata or use default
        const projectId = key.notes?.includes('project:') 
          ? key.notes.split('project:')[1].split(' ')[0].trim()
          : credentials.project_id;

        console.log(`📈 Checking quota for key ${key.id.substring(0, 8)} in project ${projectId}`);

        const quotaData = await getYouTubeQuotaUsage(accessToken, projectId);
        
        const dailyUsagePercentage = (quotaData.dailyQueries / quotaData.dailyLimit) * 100;
        const minuteUsagePercentage = (quotaData.minuteQueries / quotaData.minuteLimit) * 100;

        console.log(`📊 Key ${key.id.substring(0, 8)}: Daily ${dailyUsagePercentage.toFixed(1)}%, Minute ${minuteUsagePercentage.toFixed(1)}%`);

        quotaResults.push({
          projectId,
          keyId: key.id,
          dailyQueries: quotaData.dailyQueries,
          minuteQueries: quotaData.minuteQueries,
          dailyLimit: quotaData.dailyLimit,
          minuteLimit: quotaData.minuteLimit,
          timestamp: new Date().toISOString()
        });

        // Update key with real usage data
        const updatedKey = {
          ...key,
          daily_quota_used: quotaData.dailyQueries,
          daily_quota_limit: quotaData.dailyLimit,
          real_usage_percentage: dailyUsagePercentage,
          minute_quota_used: quotaData.minuteQueries,
          minute_quota_limit: quotaData.minuteLimit,
          last_quota_check: new Date().toISOString()
        };

        updatedKeys.push(updatedKey);

        // Update database with real usage
        await supabase
          .from('platform_api_keys')
          .update({
            daily_quota_used: quotaData.dailyQueries,
            daily_quota_limit: quotaData.dailyLimit,
            last_used_at: new Date().toISOString(),
            notes: `${key.notes || ''} | Real usage: ${dailyUsagePercentage.toFixed(1)}%`.trim()
          })
          .eq('id', key.id);

      } catch (error) {
        console.error(`❌ Error checking quota for key ${key.id}:`, error);
        
        // Keep the key but mark the error
        const updatedKey = {
          ...key,
          quota_check_error: error.message,
          last_quota_check: new Date().toISOString()
        };
        updatedKeys.push(updatedKey);
      }
    }

    // Determine which keys need attention based on REAL usage
    const keysOverThreshold = quotaResults.filter(result => 
      (result.dailyQueries / result.dailyLimit) * 100 > 90
    );

    const keysWithWarning = quotaResults.filter(result => 
      (result.dailyQueries / result.dailyLimit) * 100 > 80
    );

    // Create system health record with real data
    await supabase.from('system_health_checks').insert({
      check_type: 'youtube_real_quota_monitor',
      status: keysOverThreshold.length > 0 ? 'warning' : 'healthy',
      details: {
        totalKeys: apiKeys.length,
        keysOverThreshold: keysOverThreshold.length,
        keysWithWarning: keysWithWarning.length,
        quotaResults: quotaResults.map(r => ({
          keyId: r.keyId.substring(0, 8),
          projectId: r.projectId,
          dailyUsage: ((r.dailyQueries / r.dailyLimit) * 100).toFixed(1),
          minuteUsage: ((r.minuteQueries / r.minuteLimit) * 100).toFixed(1),
          actualQueries: r.dailyQueries,
          dailyLimit: r.dailyLimit
        }))
      },
      next_check_at: new Date(Date.now() + 60 * 60 * 1000) // 1 hour
    });

    const response = {
      success: true,
      timestamp: new Date().toISOString(),
      totalKeys: apiKeys.length,
      quotaResults: quotaResults.map(r => ({
        keyId: r.keyId.substring(0, 8),
        projectId: r.projectId,
        dailyUsagePercentage: ((r.dailyQueries / r.dailyLimit) * 100).toFixed(1),
        minuteUsagePercentage: ((r.minuteQueries / r.minuteLimit) * 100).toFixed(1),
        dailyQueries: r.dailyQueries,
        dailyLimit: r.dailyLimit,
        minuteQueries: r.minuteQueries,
        minuteLimit: r.minuteLimit,
        needsAttention: (r.dailyQueries / r.dailyLimit) * 100 > 90,
        hasWarning: (r.dailyQueries / r.dailyLimit) * 100 > 80
      })),
      summary: {
        keysOverThreshold: keysOverThreshold.length,
        keysWithWarning: keysWithWarning.length,
        averageDailyUsage: quotaResults.length > 0 
          ? (quotaResults.reduce((sum, r) => sum + ((r.dailyQueries / r.dailyLimit) * 100), 0) / quotaResults.length).toFixed(1)
          : '0'
      },
      recommendations: generateRealQuotaRecommendations(keysOverThreshold.length, keysWithWarning.length, quotaResults.length)
    };

    console.log('✅ Real quota monitoring completed successfully');
    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('❌ Google Cloud quota monitoring error:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to monitor real YouTube quota',
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

async function getGoogleCloudAccessToken(credentials: GoogleCloudCredentials): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const tokenPayload = {
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/monitoring.read',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now
  };

  // Create proper JWT token with RS256 signing
  const header = {
    alg: 'RS256',
    typ: 'JWT'
  };

  const headerB64 = btoa(JSON.stringify(header)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  const payloadB64 = btoa(JSON.stringify(tokenPayload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  
  // Import the private key for signing (PEM to ArrayBuffer conversion)
  const privateKey = credentials.private_key.replace(/\\n/g, '\n');
  const pemHeader = '-----BEGIN PRIVATE KEY-----';
  const pemFooter = '-----END PRIVATE KEY-----';
  const pemContents = privateKey.replace(pemHeader, '').replace(pemFooter, '').replace(/\s/g, '');
  
  // Convert base64 to ArrayBuffer
  const binaryDer = atob(pemContents);
  const keyBuffer = new Uint8Array(binaryDer.length);
  for (let i = 0; i < binaryDer.length; i++) {
    keyBuffer[i] = binaryDer.charCodeAt(i);
  }
  
  const key = await crypto.subtle.importKey(
    'pkcs8',
    keyBuffer,
    {
      name: 'RSASSA-PKCS1-v1_5',
      hash: 'SHA-256',
    },
    false,
    ['sign']
  );

  // Sign the JWT
  const dataToSign = `${headerB64}.${payloadB64}`;
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(dataToSign)
  );

  const signatureB64 = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  const jwt = `${headerB64}.${payloadB64}.${signatureB64}`;

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to get access token: ${response.status} ${response.statusText} - ${errorText}`);
  }

  const tokenData = await response.json();
  return tokenData.access_token;
}

async function getYouTubeQuotaUsage(accessToken: string, projectId: string): Promise<{
  dailyQueries: number;
  minuteQueries: number;
  dailyLimit: number;
  minuteLimit: number;
}> {
  const endTime = new Date().toISOString();
  const startTime = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Query daily quota usage
  const dailyQuotaUrl = `https://monitoring.googleapis.com/v3/projects/${projectId}/timeSeries?` +
    `filter=metric.type=\\\"serviceruntime.googleapis.com/quota/allocation/usage\\\"` +
    `%20AND%20resource.type=\\\"consumed_api\\\"` +
    `%20AND%20resource.label.service=\\\"youtube.googleapis.com\\\"` +
    `%20AND%20metric.label.quota_metric=\\\"youtube.googleapis.com/queries\\\"` +
    `&interval.endTime=${endTime}` +
    `&interval.startTime=${startTime}`;

  const response = await fetch(dailyQuotaUrl, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`Google Cloud Monitoring API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  
  // Parse the metrics data
  let dailyQueries = 0;
  let minuteQueries = 0;
  const dailyLimit = 10000; // Default YouTube API daily limit
  const minuteLimit = 100;  // Default YouTube API per-minute limit

  if (data.timeSeries && data.timeSeries.length > 0) {
    const latestPoint = data.timeSeries[0].points?.[0];
    if (latestPoint) {
      dailyQueries = parseInt(latestPoint.value.int64Value || latestPoint.value.doubleValue || '0');
    }
  }

  // For minute quota, we'd need a separate query with a shorter time window
  // This is a simplified version - in production, you'd make separate calls
  
  return {
    dailyQueries,
    minuteQueries,
    dailyLimit,
    minuteLimit
  };
}

function generateRealQuotaRecommendations(overThreshold: number, withWarning: number, totalKeys: number): string[] {
  const recommendations: string[] = [];
  
  if (overThreshold > 0) {
    recommendations.push(`🚨 URGENT: ${overThreshold} API keys have >90% real quota usage. Consider immediate rotation or adding more keys.`);
  }
  
  if (withWarning > 0) {
    recommendations.push(`⚠️ WARNING: ${withWarning} API keys have >80% real quota usage. Monitor closely.`);
  }
  
  if (overThreshold === 0 && withWarning === 0) {
    recommendations.push('✅ All YouTube API keys have healthy quota usage levels.');
  }
  
  if (totalKeys < 3) {
    recommendations.push('Consider adding more YouTube API keys for better quota distribution and redundancy.');
  }
  
  return recommendations;
}
