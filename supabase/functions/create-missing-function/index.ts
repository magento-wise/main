import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    });
  }

  try {
    console.log('🔧 Creating missing get_processing_events_by_user_id function...');
    
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Create the missing function
    const { error: createError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE OR REPLACE FUNCTION public.get_processing_events_by_user_id(p_user_id UUID)
        RETURNS TABLE (
          id UUID,
          article_id UUID,
          user_id UUID,
          customer_id UUID,
          event_type TEXT,
          status TEXT,
          created_at TIMESTAMPTZ,
          updated_at TIMESTAMPTZ
        ) 
        LANGUAGE plpgsql
        SECURITY DEFINER
        AS $$
        BEGIN
          RETURN QUERY
          SELECT 
            pe.id,
            pe.article_id,
            pe.user_id,
            pe.customer_id,
            pe.event_type,
            pe.status,
            pe.created_at,
            pe.updated_at
          FROM processing_events pe
          WHERE pe.user_id = p_user_id
          ORDER BY pe.created_at DESC;
        END;
        $$;
      `
    });

    if (createError) {
      console.error('❌ Error creating function:', createError);
      return new Response(
        JSON.stringify({
          success: false,
          error: createError.message,
          timestamp: new Date().toISOString()
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500
        }
      );
    }

    // Grant execute permission
    const { error: grantError } = await supabase.rpc('exec_sql', {
      sql: `
        GRANT EXECUTE ON FUNCTION public.get_processing_events_by_user_id(UUID) TO authenticated;
      `
    });

    if (grantError) {
      console.error('❌ Error granting permissions:', grantError);
      return new Response(
        JSON.stringify({
          success: false,
          error: grantError.message,
          timestamp: new Date().toISOString()
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500
        }
      );
    }

    console.log('✅ Function created successfully');

    return new Response(
      JSON.stringify({
        success: true,
        message: 'get_processing_events_by_user_id function created successfully',
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error: any) {
    console.error('❌ Function creation failed:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
}); 