import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface YouTubeApiKey {
  id: string;
  api_key: string;
  is_active: boolean;
  daily_quota_limit: number;
  daily_quota_used: number;
  error_count: number;
  last_used_at?: string;
  created_at: string;
}

interface ApiSelectionRequest {
  operation: 'channel_extract' | 'video_details' | 'search' | 'playlist';
  requiredQuota?: number;
  fallbackCount?: number;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { operation, requiredQuota = 1, fallbackCount = 3 }: ApiSelectionRequest = await req.json();

    console.log(`🎯 Smart API selection for operation: ${operation}, quota needed: ${requiredQuota}`);

    // Get all active YouTube API keys with usage stats
    const { data: apiKeys, error: keysError } = await supabase
      .from('youtube_api_keys')
      .select('*')
      .eq('is_active', true)
      .order('error_count', { ascending: true }) // Prefer keys with fewer errors
      .order('daily_quota_used', { ascending: true }); // Then prefer keys with less usage

    if (keysError) {
      throw new Error(`Failed to fetch API keys: ${keysError.message}`);
    }

    if (!apiKeys || apiKeys.length === 0) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'No active YouTube API keys available',
          recommendation: 'Please add YouTube API keys in AI Tools settings'
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Filter and rank API keys
    const availableKeys = apiKeys.filter(key => {
      const remainingQuota = key.daily_quota_limit - (key.daily_quota_used || 0);
      const errorRate = key.error_count / Math.max(1, getDaysSinceCreation(key.created_at));
      
      return remainingQuota >= requiredQuota && 
             errorRate < 50 && // Less than 50 errors per day on average
             key.error_count < 100; // Total error count threshold
    });

    if (availableKeys.length === 0) {
      // Try to reset quotas automatically if no keys have sufficient quota
      console.log('🔄 No keys with sufficient quota, attempting automatic reset...');
      
      const resetResponse = await supabase.functions.invoke('reset-youtube-quotas', {
        body: { 
          triggerType: 'smart_selector_fallback',
          reason: `No keys available for ${operation} operation requiring ${requiredQuota} quota`
        }
      });

      if (!resetResponse.error) {
        // Retry with fresh quotas
        const { data: refreshedKeys } = await supabase
          .from('youtube_api_keys')
          .select('*')
          .eq('is_active', true)
          .order('error_count', { ascending: true });

        const refreshedAvailable = refreshedKeys?.filter(key => {
          const remainingQuota = key.daily_quota_limit - (key.daily_quota_used || 0);
          return remainingQuota >= requiredQuota;
        }) || [];

        if (refreshedAvailable.length > 0) {
          return buildSuccessResponse(refreshedAvailable, fallbackCount, operation, requiredQuota);
        }
      }

      return new Response(
        JSON.stringify({
          success: false,
          error: 'No API keys with sufficient quota available',
          recommendation: 'Add more YouTube API keys or wait for quota reset',
          availableKeys: apiKeys.length,
          minimumQuotaNeeded: requiredQuota
        }),
        { 
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    return buildSuccessResponse(availableKeys, fallbackCount, operation, requiredQuota);

  } catch (error: any) {
    console.error('❌ Smart API selector error:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to select YouTube API key'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

function buildSuccessResponse(
  availableKeys: YouTubeApiKey[], 
  fallbackCount: number, 
  operation: string, 
  requiredQuota: number
) {
  // Calculate scores for each key (lower is better)
  const scoredKeys = availableKeys.map(key => {
    const usageRatio = (key.daily_quota_used || 0) / key.daily_quota_limit;
    const errorRate = key.error_count / Math.max(1, getDaysSinceCreation(key.created_at));
    const hoursSinceLastUse = key.last_used_at ? 
      (Date.now() - new Date(key.last_used_at).getTime()) / (1000 * 60 * 60) : 0;
    
    // Lower score is better
    const score = (usageRatio * 0.4) + (errorRate * 0.4) + (1 / Math.max(1, hoursSinceLastUse) * 0.2);
    
    return { ...key, score };
  }).sort((a, b) => a.score - b.score);

  // Select primary key and fallbacks
  const primaryKey = scoredKeys[0];
  const fallbackKeys = scoredKeys.slice(1, fallbackCount + 1);

  console.log(`✅ Selected primary key: ${primaryKey.id.substring(0, 8)} (score: ${primaryKey.score.toFixed(3)})`);
  console.log(`🔄 Fallback keys: ${fallbackKeys.length}`);

  return new Response(
    JSON.stringify({
      success: true,
      primaryKey: {
        id: primaryKey.id,
        api_key: primaryKey.api_key,
        remainingQuota: primaryKey.daily_quota_limit - (primaryKey.daily_quota_used || 0),
        errorCount: primaryKey.error_count,
        score: primaryKey.score
      },
      fallbackKeys: fallbackKeys.map(key => ({
        id: key.id,
        api_key: key.api_key,
        remainingQuota: key.daily_quota_limit - (key.daily_quota_used || 0),
        errorCount: key.error_count,
        score: key.score
      })),
      operation,
      requiredQuota,
      totalAvailableKeys: availableKeys.length,
      recommendations: generateUsageRecommendations(scoredKeys)
    }),
    { 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    }
  );
}

function getDaysSinceCreation(createdAt: string): number {
  const created = new Date(createdAt);
  const now = new Date();
  return Math.max(1, Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)));
}

function generateUsageRecommendations(scoredKeys: any[]): string[] {
  const recommendations: string[] = [];
  
  const highUsageKeys = scoredKeys.filter(k => 
    (k.daily_quota_used || 0) / k.daily_quota_limit > 0.8
  ).length;
  
  if (highUsageKeys > scoredKeys.length * 0.5) {
    recommendations.push('Consider adding more API keys - majority are at high usage');
  }
  
  const highErrorKeys = scoredKeys.filter(k => k.error_count > 50).length;
  if (highErrorKeys > 0) {
    recommendations.push(`${highErrorKeys} keys have high error counts - consider replacement`);
  }
  
  if (scoredKeys.length < 3) {
    recommendations.push('Add more API keys for better redundancy');
  } else {
    recommendations.push('Good API key diversity maintained');
  }
  
  return recommendations;
}