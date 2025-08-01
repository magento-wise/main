import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🔍 Testing API key configuration...');
    
    const results = {
      openai: {
        configured: false,
        testable: false,
        error: null
      },
      claude: {
        configured: false,
        testable: false,
        error: null
      },
      environment: {
        supabaseUrl: !!Deno.env.get('SUPABASE_URL'),
        supabaseKey: !!Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
        openaiKey: !!Deno.env.get('OPENAI_API_KEY'),
        claudeKey: !!Deno.env.get('ANTHROPIC_API_KEY')
      }
    };

    // Test OpenAI API key
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (openaiApiKey) {
      results.openai.configured = true;
      
      try {
        // Test OpenAI API with a simple request
        const response = await fetch('https://api.openai.com/v1/models', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${openaiApiKey}`,
            'Content-Type': 'application/json',
          }
        });

        if (response.ok) {
          results.openai.testable = true;
          console.log('✅ OpenAI API key is valid');
        } else {
          results.openai.error = `OpenAI API returned status: ${response.status}`;
          console.log('❌ OpenAI API key test failed:', response.status);
        }
      } catch (error) {
        results.openai.error = error.message;
        console.log('❌ OpenAI API key test error:', error.message);
      }
    } else {
      results.openai.error = 'OpenAI API key not configured';
      console.log('❌ OpenAI API key not found in environment');
    }

    // Test Claude API key
    const claudeApiKey = Deno.env.get('ANTHROPIC_API_KEY');
    if (claudeApiKey) {
      results.claude.configured = true;
      
      try {
        // Test Claude API with a simple request
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': claudeApiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-3-sonnet-20240229',
            max_tokens: 10,
            messages: [
              {
                role: 'user',
                content: 'Hello'
              }
            ]
          })
        });

        if (response.ok) {
          results.claude.testable = true;
          console.log('✅ Claude API key is valid');
        } else {
          results.claude.error = `Claude API returned status: ${response.status}`;
          console.log('❌ Claude API key test failed:', response.status);
        }
      } catch (error) {
        results.claude.error = error.message;
        console.log('❌ Claude API key test error:', error.message);
      }
    } else {
      results.claude.error = 'Claude API key not configured';
      console.log('❌ Claude API key not found in environment');
    }

    console.log('📊 API Key Test Results:', results);

    return new Response(JSON.stringify({
      success: true,
      results: results,
      summary: {
        openaiWorking: results.openai.configured && results.openai.testable,
        claudeWorking: results.claude.configured && results.claude.testable,
        anyWorking: (results.openai.configured && results.openai.testable) || 
                   (results.claude.configured && results.claude.testable)
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ API key test function error:', error);
    
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      details: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}); 