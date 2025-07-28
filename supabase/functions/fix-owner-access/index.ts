import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://cdn.skypack.dev/@supabase/supabase-js@2.49.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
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

    // Verify user authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('🔧 Fixing owner access for user:', user.id, user.email);

    // Add user to owner_config table
    const { data: ownerData, error: ownerError } = await supabase
      .from('owner_config')
      .upsert({
        owner_user_id: user.id,
        system_status: 'active',
        global_settings: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'owner_user_id'
      });

    if (ownerError) {
      console.error('❌ Error adding user to owner_config:', ownerError);
      return new Response(JSON.stringify({ 
        success: false, 
        error: 'Failed to add user to owner_config: ' + ownerError.message 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('✅ Successfully added user to owner_config');

    // Verify the fix by checking if user is now an owner
    const { data: verifyData, error: verifyError } = await supabase
      .from('owner_config')
      .select('*')
      .eq('owner_user_id', user.id)
      .single();

    if (verifyError) {
      console.error('❌ Error verifying owner access:', verifyError);
      return new Response(JSON.stringify({ 
        success: false, 
        error: 'Failed to verify owner access: ' + verifyError.message 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('✅ Owner access verified successfully');

    return new Response(JSON.stringify({
      success: true,
      message: 'Owner access fixed successfully',
      user: {
        id: user.id,
        email: user.email
      },
      ownerConfig: verifyData
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('❌ Unexpected error:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: 'Unexpected error: ' + error.message 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
}); 