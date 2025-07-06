import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('🗑️ Delete User Edge Function called');
    
    const { userId } = await req.json();

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'User ID is required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      )
    }

    // Initialize Supabase client with service role key for admin operations
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Initialize regular client for RLS operations
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log(`🔍 Starting user deletion process for user: ${userId}`);

    // Get customer ID first
    const { data: customer } = await supabaseAdmin
      .from('customers')
      .select('id')
      .eq('user_id', userId)
      .single();

    console.log('📋 Found customer:', customer?.id);

    // Delete all related data in correct order to handle foreign key constraints
    console.log('🧹 Cleaning up user data...');

    // CRITICAL: Delete ALL audit_log entries first (they reference auth.users)
    console.log('🗂️ Cleaning up audit logs...');
    try {
      const auditResult = await supabaseAdmin.from('audit_log').delete().eq('user_id', userId);
      console.log('✅ Audit logs deleted:', auditResult);
    } catch (err) {
      console.error('❌ Failed to delete audit logs:', err);
    }

    // Also delete audit logs where user_id might be null but record_id matches user
    try {
      const auditByRecordResult = await supabaseAdmin.from('audit_log').delete().eq('record_id', userId);
      console.log('✅ Audit logs by record_id deleted:', auditByRecordResult);
    } catch (err) {
      console.error('❌ Failed to delete audit logs by record_id:', err);
    }

    // 1. Delete user-specific data (tables that directly reference user_id)
    const userCleanupOperations = [
      () => supabaseAdmin.from('user_generation_stats').delete().eq('user_id', userId),
      () => supabaseAdmin.from('user_limit_overrides').delete().eq('user_id', userId),
      () => supabaseAdmin.from('token_transactions').delete().eq('user_id', userId),
      () => supabaseAdmin.from('ai_service_usage').delete().eq('user_id', userId),
      () => supabaseAdmin.from('user_api_keys').delete().eq('user_id', userId),
      () => supabaseAdmin.from('user_banner_settings').delete().eq('user_id', userId),
      () => supabaseAdmin.from('article_previews').delete().eq('user_id', userId),
      () => supabaseAdmin.from('notifications').delete().eq('user_id', userId),
      () => supabaseAdmin.from('developer_accounts').delete().eq('user_id', userId),
    ];

    for (const operation of userCleanupOperations) {
      try {
        const result = await operation();
        console.log('✅ Cleanup operation completed:', result);
      } catch (err) {
        console.error('❌ Cleanup operation failed (continuing):', err);
      }
    }

    // 2. Delete customer-related data if customer exists
    if (customer?.id) {
      console.log('🏢 Cleaning up customer data...');
      
      const customerCleanupOperations = [
        // Delete in dependency order (child tables first)
        () => supabaseAdmin.from('article_banners').delete().eq('customer_id', customer.id),
        () => supabaseAdmin.from('articles').delete().eq('customer_id', customer.id),
        () => supabaseAdmin.from('processing_events').delete().eq('customer_id', customer.id),
        () => supabaseAdmin.from('seo_keywords').delete().eq('customer_id', customer.id),
        () => supabaseAdmin.from('platform_connections').delete().eq('customer_id', customer.id),
        () => supabaseAdmin.from('reviews').delete().eq('customer_id', customer.id),
        () => supabaseAdmin.from('support_tickets').delete().eq('customer_id', customer.id),
        () => supabaseAdmin.from('youtube_channels').delete().eq('customer_id', customer.id),
        () => supabaseAdmin.from('customers').delete().eq('id', customer.id), // Delete customer last
      ];

      for (const operation of customerCleanupOperations) {
        try {
          const result = await operation();
          console.log('✅ Customer cleanup operation completed:', result);
        } catch (err) {
          console.error('❌ Customer cleanup operation failed (continuing):', err);
        }
      }
    }

    // 3. Delete profile (this might also have dependencies)
    try {
      const result = await supabaseAdmin.from('profiles').delete().eq('id', userId);
      console.log('✅ Profile deleted:', result);
    } catch (err) {
      console.error('❌ Failed to delete profile (continuing):', err);
    }

    // 4. Finally delete from auth.users using admin client
    console.log('👤 Deleting user from auth.users...');
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    
    if (deleteError) {
      console.error('❌ Failed to delete user from auth:', deleteError);
      throw deleteError;
    }

    console.log('✅ User deletion completed successfully');

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'User and all related data deleted successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: any) {
    console.error('❌ Delete user function error:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to delete user',
        details: error.stack 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})