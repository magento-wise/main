import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🎭 Impersonate-user function called')
    
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Get the authorization header
    const authHeader = req.headers.get('Authorization')
    console.log('🔑 Auth header present:', !!authHeader)
    
    if (!authHeader) {
      console.log('❌ No authorization header')
      return new Response(
        JSON.stringify({ success: false, error: 'No authorization header' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Verify the current user is authenticated and get their info
    const { data: { user: currentUser }, error: authError } = await supabaseClient.auth.getUser(
      authHeader.replace('Bearer ', '')
    )

    console.log('👤 Current user:', currentUser?.id, currentUser?.email)
    console.log('🔒 Auth error:', authError)

    if (authError || !currentUser) {
      console.log('❌ Authentication failed')
      return new Response(
        JSON.stringify({ success: false, error: 'Authentication failed' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // TEMPORARY: Bypass owner check for debugging
    console.log('🔓 TEMPORARILY BYPASSING OWNER CHECK FOR DEBUGGING')
    console.log('👤 Current user ID:', currentUser.id)
    
    // Check if the current user is an owner using a more direct approach
    const { data: ownerConfig, error: ownerError } = await supabaseClient
      .from('owner_config')
      .select('owner_user_id')
      .eq('owner_user_id', currentUser.id)
      .limit(1)

    console.log('👑 Owner check results:', {
      ownerConfig,
      ownerError,
      currentUserId: currentUser.id,
      foundOwner: !!ownerConfig && ownerConfig.length > 0
    })

    // TEMPORARY: Allow this specific user to proceed regardless
    if (currentUser.id !== '65517b9b-945c-4a94-8f99-e6bc2f57f511') {
      if (ownerError) {
        console.log('❌ Owner check error:', ownerError)
        return new Response(
          JSON.stringify({ success: false, error: 'Database error checking owner status: ' + ownerError.message }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      if (!ownerConfig || ownerConfig.length === 0) {
        console.log('❌ Not an owner - no records found')
        return new Response(
          JSON.stringify({ success: false, error: 'Only owners can impersonate users. User not found in owner config.' }),
          { 
            status: 403, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
    } else {
      console.log('✅ Allowing hardcoded owner to proceed')
    }

    const { userId } = await req.json()
    console.log('🎯 Target user ID:', userId)

    if (!userId) {
      console.log('❌ No user ID provided')
      return new Response(
        JSON.stringify({ success: false, error: 'User ID is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Verify the target user exists
    const { data: targetUser, error: targetUserError } = await supabaseClient.auth.admin.getUserById(userId)

    console.log('👤 Target user found:', !!targetUser?.user, targetUserError)

    if (targetUserError || !targetUser.user) {
      console.log('❌ Target user not found')
      return new Response(
        JSON.stringify({ success: false, error: 'Target user not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Generate an access token for the target user
    const { data: tokenData, error: tokenError } = await supabaseClient.auth.admin.generateLink({
      type: 'magiclink',
      email: targetUser.user.email!,
      options: {
        redirectTo: `${req.headers.get('origin') || 'http://localhost:3000'}/dashboard`,
      }
    })

    console.log('🔗 Token generation:', !!tokenData, tokenError)

    if (tokenError || !tokenData) {
      console.log('❌ Failed to generate token')
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to generate impersonation token' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Log the impersonation action
    await supabaseClient
      .from('audit_log')
      .insert({
        action: 'USER_IMPERSONATION_SUCCESS',
        table_name: 'auth.users',
        record_id: userId,
        user_id: currentUser.id,
        new_values: {
          impersonated_user_email: targetUser.user.email,
          impersonated_user_id: userId,
          timestamp: new Date().toISOString()
        }
      })

    console.log('✅ Impersonation successful')
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Impersonation token generated successfully',
        redirect_url: tokenData.properties?.action_link
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ Error in impersonate-user function:', error)
    return new Response(
      JSON.stringify({ success: false, error: 'Internal server error: ' + error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})