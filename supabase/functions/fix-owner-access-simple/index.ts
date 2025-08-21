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
    // Use service role key to bypass RLS
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get the user ID from the request body or use the specific user ID
    const body = await req.json().catch(() => ({}));
    const userId = body.userId || '65517b9b-945c-4a94-8f99-e6bc2f57f511'; // yacov@ygl.co.il

    console.log('🔧 Fixing owner access for user:', userId);

    // Add user to owner_config table using service role
    const { data: ownerData, error: ownerError } = await supabase
      .from('owner_config')
      .upsert({
        owner_user_id: userId,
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

    // Update platform_api_keys to be owned by this user
    const { data: apiKeysData, error: apiKeysError } = await supabase
      .from('platform_api_keys')
      .update({ user_id: userId })
      .is('user_id', null);

    if (apiKeysError) {
      console.error('❌ Error updating platform_api_keys:', apiKeysError);
      return new Response(JSON.stringify({ 
        success: false, 
        error: 'Failed to update platform_api_keys: ' + apiKeysError.message 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('✅ Successfully updated platform_api_keys');

    // Verify the fix
    const { data: verifyData, error: verifyError } = await supabase
      .from('owner_config')
      .select('*')
      .eq('owner_user_id', userId)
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
        id: userId,
        email: 'yacov@ygl.co.il'
      },
      ownerConfig: verifyData,
      apiKeysUpdated: apiKeysData?.length || 0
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