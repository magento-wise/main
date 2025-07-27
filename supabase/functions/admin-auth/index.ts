import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    if (req.method === 'POST') {
      const { email, password, action } = await req.json()

      if (action === 'login') {
        // Admin login
        const { data: authData, error: authError } = await supabaseClient.auth.signInWithPassword({
          email,
          password,
        })

        if (authError) {
          return new Response(
            JSON.stringify({ 
              error: 'Invalid credentials',
              details: authError.message 
            }),
            { 
              status: 401, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }

        // Check if user is admin
        const { data: userData, error: userError } = await supabaseClient
          .from('auth.users')
          .select('id, email, raw_user_meta_data')
          .eq('email', email)
          .single()

        if (userError || !userData) {
          return new Response(
            JSON.stringify({ error: 'User not found' }),
            { 
              status: 404, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }

        const isAdmin = userData.raw_user_meta_data?.role === 'admin' || 
                       email === 'yacov@ygl.co.il'

        if (!isAdmin) {
          return new Response(
            JSON.stringify({ error: 'Access denied. Admin privileges required.' }),
            { 
              status: 403, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }

        // Log admin login
        await supabaseClient
          .from('audit_logs')
          .insert({
            user_id: userData.id,
            action: 'admin_login',
            resource_type: 'auth',
            resource_id: userData.id,
            details: {
              email: email,
              login_time: new Date().toISOString(),
              user_agent: req.headers.get('user-agent') || 'Unknown'
            },
            ip_address: req.headers.get('x-forwarded-for') || 
                       req.headers.get('x-real-ip') || 
                       'Unknown'
          })

        return new Response(
          JSON.stringify({
            success: true,
            user: {
              id: userData.id,
              email: userData.email,
              role: 'admin',
              is_admin: true
            },
            session: authData.session
          }),
          { 
            status: 200, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      if (action === 'verify') {
        // Verify admin token
        const authHeader = req.headers.get('Authorization')
        if (!authHeader) {
          return new Response(
            JSON.stringify({ error: 'No authorization header' }),
            { 
              status: 401, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }

        const { data: { user }, error } = await supabaseClient.auth.getUser(
          authHeader.replace('Bearer ', '')
        )

        if (error || !user) {
          return new Response(
            JSON.stringify({ error: 'Invalid token' }),
            { 
              status: 401, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }

        const isAdmin = user.user_metadata?.role === 'admin' || 
                       user.email === 'yacov@ygl.co.il'

        return new Response(
          JSON.stringify({
            valid: true,
            user: {
              id: user.id,
              email: user.email,
              role: isAdmin ? 'admin' : 'user',
              is_admin: isAdmin
            }
          }),
          { 
            status: 200, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      if (action === 'create_user') {
        // Create new user (admin only)
        const authHeader = req.headers.get('Authorization')
        if (!authHeader) {
          return new Response(
            JSON.stringify({ error: 'No authorization header' }),
            { 
              status: 401, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }

        const { data: { user: adminUser }, error: adminError } = await supabaseClient.auth.getUser(
          authHeader.replace('Bearer ', '')
        )

        if (adminError || !adminUser) {
          return new Response(
            JSON.stringify({ error: 'Invalid admin token' }),
            { 
              status: 401, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }

        const isAdmin = adminUser.user_metadata?.role === 'admin' || 
                       adminUser.email === 'yacov@ygl.co.il'

        if (!isAdmin) {
          return new Response(
            JSON.stringify({ error: 'Admin privileges required' }),
            { 
              status: 403, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }

        const { newEmail, newPassword, role = 'user' } = await req.json()

        // Create new user
        const { data: newUser, error: createError } = await supabaseClient.auth.admin.createUser({
          email: newEmail,
          password: newPassword,
          user_metadata: {
            role: role,
            created_by: adminUser.id
          },
          email_confirm: true
        })

        if (createError) {
          return new Response(
            JSON.stringify({ 
              error: 'Failed to create user',
              details: createError.message 
            }),
            { 
              status: 400, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }

        // Log user creation
        await supabaseClient
          .from('audit_logs')
          .insert({
            user_id: adminUser.id,
            action: 'user_created',
            resource_type: 'user',
            resource_id: newUser.user?.id,
            details: {
              created_email: newEmail,
              created_role: role,
              created_by: adminUser.email
            },
            ip_address: req.headers.get('x-forwarded-for') || 
                       req.headers.get('x-real-ip') || 
                       'Unknown'
          })

        return new Response(
          JSON.stringify({
            success: true,
            user: {
              id: newUser.user?.id,
              email: newUser.user?.email,
              role: role
            }
          }),
          { 
            status: 201, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
    }

    if (req.method === 'GET') {
      // Get admin dashboard data
      const authHeader = req.headers.get('Authorization')
      if (!authHeader) {
        return new Response(
          JSON.stringify({ error: 'No authorization header' }),
          { 
            status: 401, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      const { data: { user }, error } = await supabaseClient.auth.getUser(
        authHeader.replace('Bearer ', '')
      )

      if (error || !user) {
        return new Response(
          JSON.stringify({ error: 'Invalid token' }),
          { 
            status: 401, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      const isAdmin = user.user_metadata?.role === 'admin' || 
                     user.email === 'yacov@ygl.co.il'

      if (!isAdmin) {
        return new Response(
          JSON.stringify({ error: 'Admin privileges required' }),
          { 
            status: 403, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      // Get system statistics
      const [
        { count: totalUsers },
        { count: totalCalls },
        { count: processingJobs },
        { data: recentActivity }
      ] = await Promise.all([
        supabaseClient.from('auth.users').select('*', { count: 'exact', head: true }),
        supabaseClient.from('sales_calls').select('*', { count: 'exact', head: true }),
        supabaseClient.from('processing_queue').select('*', { count: 'exact', head: true }).eq('status', 'processing'),
        supabaseClient.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(10)
      ])

      return new Response(
        JSON.stringify({
          stats: {
            total_users: totalUsers || 0,
            total_calls: totalCalls || 0,
            processing_jobs: processingJobs || 0
          },
          recent_activity: recentActivity || []
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { 
        status: 405, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Admin auth error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})