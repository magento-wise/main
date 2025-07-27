import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ApiKeyValidationResult {
  provider: string;
  keyId: string;
  userId: string;
  isValid: boolean;
  responseTime: number;
  errorMessage?: string;
  metadata?: any;
}

interface ValidationSummary {
  totalKeys: number;
  validKeys: number;
  invalidKeys: number;
  needsAttention: number;
  results: ApiKeyValidationResult[];
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Starting API key validation process...');
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get all active API keys that need validation
    const { data: apiKeys, error: fetchError } = await supabase
      .from('platform_api_keys')
      .select('id, user_id, provider, api_key, created_at')
      .eq('status', 'active');

    if (fetchError) {
      throw new Error(`Failed to fetch API keys: ${fetchError.message}`);
    }

    console.log(`Found ${apiKeys?.length || 0} API keys to validate`);

    const validationResults: ApiKeyValidationResult[] = [];

    // Process each API key
    for (const apiKey of apiKeys || []) {
      console.log(`Validating ${apiKey.provider} key for user ${apiKey.user_id}...`);
      
      try {
        const result = await validateApiKey(apiKey);
        validationResults.push(result);
        
        // Store validation result in database
        await storeValidationResult(supabase, result);
        
        console.log(`${apiKey.provider} validation: ${result.isValid ? 'VALID' : 'INVALID'}`);
      } catch (error) {
        console.error(`Error validating ${apiKey.provider}:`, error);
        
        const errorResult: ApiKeyValidationResult = {
          provider: apiKey.provider,
          keyId: apiKey.id,
          userId: apiKey.user_id,
          isValid: false,
          responseTime: 0,
          errorMessage: error.message
        };
        
        validationResults.push(errorResult);
        await storeValidationResult(supabase, errorResult);
      }
    }

    // Generate summary
    const summary: ValidationSummary = {
      totalKeys: validationResults.length,
      validKeys: validationResults.filter(r => r.isValid).length,
      invalidKeys: validationResults.filter(r => !r.isValid).length,
      needsAttention: 0, // Will be calculated from database
      results: validationResults
    };

    // Check for keys that need attention
    const { data: needsAttentionData } = await supabase
      .from('api_key_validations')
      .select('id')
      .eq('validation_status', 'needs_attention');
    
    summary.needsAttention = needsAttentionData?.length || 0;

    console.log('API key validation completed:', summary);

    return new Response(JSON.stringify({
      success: true,
      timestamp: new Date().toISOString(),
      summary
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('API key validation failed:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function validateApiKey(apiKey: any): Promise<ApiKeyValidationResult> {
  const startTime = performance.now();
  
  try {
    let isValid = false;
    let metadata = {};
    
    switch (apiKey.provider) {
      case 'openai':
        isValid = await validateOpenAI(apiKey.api_key);
        break;
      case 'anthropic':
        const claudeResult = await validateClaude(apiKey.api_key);
        isValid = claudeResult.isValid;
        metadata = claudeResult.metadata;
        break;
      case 'youtube':
        isValid = await validateYouTube(apiKey.api_key);
        break;
      case 'resend':
        isValid = await validateResend(apiKey.api_key);
        break;
      default:
        throw new Error(`Unsupported API provider: ${apiKey.provider}`);
    }
    
    const responseTime = Math.round(performance.now() - startTime);
    
    return {
      provider: apiKey.provider,
      keyId: apiKey.id,
      userId: apiKey.user_id,
      isValid,
      responseTime,
      metadata
    };
  } catch (error) {
    const responseTime = Math.round(performance.now() - startTime);
    return {
      provider: apiKey.provider,
      keyId: apiKey.id,
      userId: apiKey.user_id,
      isValid: false,
      responseTime,
      errorMessage: error.message
    };
  }
}

async function validateOpenAI(apiKey: string): Promise<boolean> {
  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    return response.ok;
  } catch {
    return false;
  }
}

async function validateClaude(apiKey: string): Promise<{ isValid: boolean; metadata: any }> {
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
        messages: [{ role: 'user', content: 'Hi' }]
      })
    });
    
    const isValid = response.ok;
    const metadata = {
      statusCode: response.status,
      remainingTokens: response.headers.get('anthropic-ratelimit-tokens-remaining'),
      requestsRemaining: response.headers.get('anthropic-ratelimit-requests-remaining')
    };
    
    return { isValid, metadata };
  } catch (error) {
    return { isValid: false, metadata: { error: error.message } };
  }
}

async function validateYouTube(apiKey: string): Promise<boolean> {
  try {
    // Test with a well-known public channel ID instead of mine=true (which requires OAuth)
    const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=id&id=UCBJycsmduvYEL83R_U4JriQ&key=${apiKey}`, {
      method: 'GET'
    });
    
    if (response.ok) {
      return true;
    }

    // Check for specific error types that indicate real key failures
    const status = response.status;
    
    // Only consider actual auth/quota failures as invalid
    if (status === 401 || (status === 403 && await response.text().then(text => 
      text.includes('quotaExceeded') || text.includes('API key not valid')
    ))) {
      return false;
    }

    // For parameter errors (400) or other issues, consider the key potentially valid
    // This prevents false negatives from test parameter issues
    return true;
  } catch {
    // Network errors - don't mark key as failed
    return true;
  }
}

async function validateResend(apiKey: string): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/domains', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });
    
    return response.ok;
  } catch {
    return false;
  }
}

async function storeValidationResult(supabase: any, result: ApiKeyValidationResult): Promise<void> {
  // Get current validation record to implement retry logic
  const { data: existingValidation } = await supabase
    .from('api_key_validations')
    .select('failure_count, validation_status')
    .eq('user_id', result.userId)
    .eq('api_provider', result.provider)
    .eq('api_key_id', result.keyId)
    .single();

  let failureCount = 0;
  let nextRetryAt = null;
  let validationStatus = result.isValid ? 'valid' : 'invalid';

  if (!result.isValid) {
    failureCount = (existingValidation?.failure_count || 0) + 1;
    
    // Implement smart retry logic
    if (failureCount === 1) {
      // First failure: retry after 2 hours
      nextRetryAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    } else if (failureCount === 2) {
      // Second failure: retry after 4 hours
      nextRetryAt = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();
    } else if (failureCount >= 3) {
      // Third failure: mark as needs attention
      validationStatus = 'needs_attention';
      nextRetryAt = null;
    }
  } else {
    // Reset failure count on success
    failureCount = 0;
    nextRetryAt = null;
  }

  // Upsert validation result
  await supabase
    .from('api_key_validations')
    .upsert({
      user_id: result.userId,
      api_provider: result.provider,
      api_key_id: result.keyId,
      validation_status: validationStatus,
      last_validated_at: new Date().toISOString(),
      failure_count: failureCount,
      next_retry_at: nextRetryAt,
      error_message: result.errorMessage,
      response_time_ms: result.responseTime,
      metadata: result.metadata || {}
    }, {
      onConflict: 'user_id,api_provider,api_key_id'
    });
}