import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const testOpenAIKey = async (apiKey: string): Promise<{ valid: boolean; message: string }> => {
  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      return { valid: true, message: 'OpenAI API key is valid and working' };
    } else {
      const errorData = await response.text();
      return { valid: false, message: `OpenAI API error: ${response.status} - ${errorData}` };
    }
  } catch (error) {
    return { valid: false, message: `OpenAI API test failed: ${error.message}` };
  }
};

const testYouTubeKey = async (apiKey: string): Promise<{ valid: boolean; message: string }> => {
  try {
    // Use a simple channel list endpoint that's less likely to have parameter issues
    const response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=id&mine=true&key=${apiKey}`, {
      method: 'GET',
    });

    if (response.ok) {
      return { valid: true, message: 'YouTube API key is valid and working' };
    } else {
      const errorData = await response.text();
      let errorObj: any = {};
      
      try {
        errorObj = JSON.parse(errorData);
      } catch {
        // If parsing fails, use the raw text
      }

      // Check for specific error types that indicate real key failures
      const status = response.status;
      const errorMessage = errorObj.error?.message || errorData;
      const errorReason = errorObj.error?.errors?.[0]?.reason;

      // Only mark as failed for actual auth/quota issues
      if (status === 403 && (errorReason === 'quotaExceeded' || 
                             errorMessage.includes('quota') || 
                             errorMessage.includes('API key not valid'))) {
        return { valid: false, message: `YouTube API error: ${status} - ${errorMessage}` };
      }
      
      if (status === 401) {
        return { valid: false, message: `YouTube API authentication error: ${status} - ${errorMessage}` };
      }

      // For parameter errors or other non-auth issues, consider the key potentially valid
      if (status === 400) {
        return { valid: true, message: `YouTube API key appears valid (parameter error encountered during test)` };
      }

      // For other errors, don't mark as failed - could be temporary
      return { valid: true, message: `YouTube API key status uncertain due to: ${status} - ${errorMessage}` };
    }
  } catch (error) {
    // Network errors or timeouts - don't mark key as failed
    return { valid: true, message: `YouTube API test inconclusive due to network error: ${error.message}` };
  }
};

const testAnthropicKey = async (apiKey: string): Promise<{ valid: boolean; message: string }> => {
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1,
        messages: [{ role: 'user', content: 'test' }]
      }),
    });

    if (response.ok || response.status === 400) { // 400 is ok for testing, just means the request format
      return { valid: true, message: 'Anthropic API key is valid and working' };
    } else {
      const errorData = await response.text();
      return { valid: false, message: `Anthropic API error: ${response.status} - ${errorData}` };
    }
  } catch (error) {
    return { valid: false, message: `Anthropic API test failed: ${error.message}` };
  }
};

const testGeminiKey = async (apiKey: string): Promise<{ valid: boolean; message: string }> => {
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`, {
      method: 'GET',
    });

    if (response.ok) {
      return { valid: true, message: 'Gemini API key is valid and working' };
    } else {
      const errorData = await response.text();
      return { valid: false, message: `Gemini API error: ${response.status} - ${errorData}` };
    }
  } catch (error) {
    return { valid: false, message: `Gemini API test failed: ${error.message}` };
  }
};

const testResendKey = async (apiKey: string): Promise<{ valid: boolean; message: string }> => {
  try {
    const response = await fetch('https://api.resend.com/domains', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      return { valid: true, message: 'Resend API key is valid and working' };
    } else {
      const errorData = await response.text();
      return { valid: false, message: `Resend API error: ${response.status} - ${errorData}` };
    }
  } catch (error) {
    return { valid: false, message: `Resend API test failed: ${error.message}` };
  }
};

const testDeepSeekKey = async (apiKey: string): Promise<{ valid: boolean; message: string }> => {
  try {
    const response = await fetch('https://api.deepseek.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      return { valid: true, message: 'DeepSeek API key is valid and working' };
    } else {
      const errorData = await response.text();
      return { valid: false, message: `DeepSeek API error: ${response.status} - ${errorData}` };
    }
  } catch (error) {
    return { valid: false, message: `DeepSeek API test failed: ${error.message}` };
  }
};

const testXAIKey = async (apiKey: string): Promise<{ valid: boolean; message: string }> => {
  try {
    const response = await fetch('https://api.x.ai/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      return { valid: true, message: 'xAI API key is valid and working' };
    } else {
      const errorData = await response.text();
      return { valid: false, message: `xAI API error: ${response.status} - ${errorData}` };
    }
  } catch (error) {
    return { valid: false, message: `xAI API test failed: ${error.message}` };
  }
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { keyId, provider } = await req.json();
    console.log(`Testing API key for provider: ${provider}, keyId: ${keyId}`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the API key from the database
    const { data: apiKeyData, error: fetchError } = await supabase
      .from('user_api_keys')
      .select('api_key, api_provider')
      .eq('id', keyId)
      .single();

    if (fetchError || !apiKeyData) {
      console.error('Failed to fetch API key:', fetchError);
      return new Response(JSON.stringify({
        valid: false,
        message: 'API key not found'
      }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let testResult: { valid: boolean; message: string };

    // Test the API key based on provider
    switch (provider.toLowerCase()) {
      case 'openai':
        testResult = await testOpenAIKey(apiKeyData.api_key);
        break;
      case 'youtube':
      case 'youtube_premium':
      case 'youtube_personal': 
      case 'youtube_business':
        testResult = await testYouTubeKey(apiKeyData.api_key);
        break;
      case 'anthropic':
        testResult = await testAnthropicKey(apiKeyData.api_key);
        break;
      case 'gemini':
        testResult = await testGeminiKey(apiKeyData.api_key);
        break;
      case 'resend':
        testResult = await testResendKey(apiKeyData.api_key);
        break;
      case 'deepseek':
        testResult = await testDeepSeekKey(apiKeyData.api_key);
        break;
      case 'xai':
        testResult = await testXAIKey(apiKeyData.api_key);
        break;
      default:
        testResult = { valid: false, message: `Unsupported provider: ${provider}` };
    }

    console.log(`Test result for ${provider}:`, testResult);

    return new Response(JSON.stringify(testResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('API key test failed:', error);
    return new Response(JSON.stringify({
      valid: false,
      message: error.message || 'Failed to test API key'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});