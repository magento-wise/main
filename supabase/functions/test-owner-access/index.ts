import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('🔍 Testing owner access for user:', user.email, user.id);

    // Test 1: Direct query to owner_config
    const { data: ownerConfig, error: ownerError } = await supabase
      .from('owner_config')
      .select('*')
      .eq('owner_user_id', user.id)
      .maybeSingle();

    console.log('Direct query result:', { ownerConfig, ownerError });

    // Test 2: Use the database function
    const { data: functionResult, error: functionError } = await supabase.rpc('validate_owner_access');

    console.log('Function result:', { functionResult, functionError });

    // Test 3: Check if user exists in auth.users
    const { data: authUser, error: authUserError } = await supabase.auth.admin.getUserById(user.id);

    console.log('Auth user check:', { authUser: !!authUser, authUserError });

    return new Response(JSON.stringify({
      success: true,
      user: {
        id: user.id,
        email: user.email
      },
      tests: {
        directQuery: {
          hasAccess: !!ownerConfig,
          data: ownerConfig,
          error: ownerError
        },
        functionCall: {
          hasAccess: functionResult,
          error: functionError
        },
        authUser: {
          exists: !!authUser,
          error: authUserError
        }
      },
      summary: {
        isOwner: !!ownerConfig || functionResult,
        method: ownerConfig ? 'direct_query' : functionResult ? 'function_call' : 'none'
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('❌ Test owner access error:', error);
    
    return new Response(JSON.stringify({ 
      error: error.message,
      success: false,
      stack: error.stack
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
