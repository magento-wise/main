import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Get the Authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Set the auth token
    supabaseClient.auth.setSession({
      access_token: authHeader.replace('Bearer ', ''),
      refresh_token: '',
    });

    // Get the current user
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    console.log('🔍 Checking access for user:', user.id);

    // Check owner status
    const { data: ownerConfig, error: ownerError } = await supabaseClient
      .from('owner_config')
      .select('*')
      .eq('owner_user_id', user.id)
      .maybeSingle();

    console.log('Owner config result:', { ownerConfig, ownerError });

    // Check customer status  
    const { data: customerData, error: customerError } = await supabaseClient
      .from('customers')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    console.log('Customer data result:', { customerData, customerError });

    const result = {
      user: {
        id: user.id,
        email: user.email,
      },
      isOwner: !!ownerConfig,
      ownerConfig,
      ownerError: ownerError?.message,
      isCustomer: !!customerData,
      customerData,
      customerError: customerError?.message,
      canAccessAdminUsers: !!ownerConfig,
    };

    console.log('Final access check result:', result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error checking user access:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        details: 'Failed to check user access'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});