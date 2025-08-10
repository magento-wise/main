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

    // Get the user from the request
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('🔧 Granting owner access for user:', user.id, user.email);

    // Only allow yacov@ygl.co.il to grant owner access
    if (user.email !== 'yacov@ygl.co.il') {
      return new Response(JSON.stringify({ 
        success: false, 
        error: 'Only yacov@ygl.co.il can grant owner access' 
      }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Create owner_config table if it doesn't exist
    const { error: createError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS public.owner_config (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
          system_status TEXT DEFAULT 'active',
          global_settings JSONB DEFAULT '{}',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          UNIQUE(owner_user_id)
        );
      `
    });

    if (createError) {
      console.error('❌ Error creating owner_config table:', createError);
    }

    // Add user to owner_config table
    const { data: ownerData, error: ownerError } = await supabase
      .from('owner_config')
      .upsert({
        owner_user_id: user.id,
        system_status: 'active',
        global_settings: {
          admin_access: true,
          full_permissions: true,
          owner: true,
          bypass_rls: true
        },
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

    console.log('✅ Successfully granted owner access to:', user.email);

    return new Response(JSON.stringify({ 
      success: true, 
      message: 'Owner access granted successfully',
      user: {
        id: user.id,
        email: user.email
      },
      ownerConfig: ownerData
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
