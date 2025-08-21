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

    // Verify admin access
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if user is owner/admin
    const { data: ownerConfig } = await supabase
      .from('owner_config')
      .select('*')
      .eq('owner_user_id', user.id)
      .single();

    if (!ownerConfig) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { action, ...payload } = await req.json();

    let result = {};

    switch (action) {
      case 'get_dashboard_data':
        result = await getDashboardData(supabase);
        break;
      
      case 'update_system_control':
        result = await updateSystemControl(supabase, user.id, payload);
        break;
      
      case 'create_limit_template':
        result = await createLimitTemplate(supabase, user.id, payload);
        break;
      
      case 'update_limit_template':
        result = await updateLimitTemplate(supabase, user.id, payload);
        break;
      
      case 'delete_limit_template':
        result = await deleteLimitTemplate(supabase, user.id, payload);
        break;
      
      case 'set_user_override':
        result = await setUserOverride(supabase, user.id, payload);
        break;
      
      case 'remove_user_override':
        result = await removeUserOverride(supabase, user.id, payload);
        break;
      
      case 'block_user':
        result = await blockUser(supabase, user.id, payload);
        break;
      
      case 'unblock_user':
        result = await unblockUser(supabase, user.id, payload);
        break;
      
      case 'emergency_stop':
        result = await emergencyStop(supabase, user.id);
        break;
      
      case 'emergency_resume':
        result = await emergencyResume(supabase, user.id);
        break;
      
      case 'get_user_limits':
        result = await getUserLimits(supabase, payload.userId);
        break;
      
      case 'bulk_apply_template':
        result = await bulkApplyTemplate(supabase, user.id, payload);
        break;
      
      case 'grant_full_access_yacov':
        result = await grantFullAccessYacov(supabase, user.id);
        break;
      
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in preview-limits-admin function:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function getDashboardData(supabase: any) {
  // Get system controls
  const { data: systemControls } = await supabase
    .from('system_controls')
    .select('*');

  // Get limit templates
  const { data: templates } = await supabase
    .from('limit_templates')
    .select('*')
    .order('created_at', { ascending: false });

  // Get user stats with overrides
  const { data: users } = await supabase
    .from('profiles')
    .select(`
      id,
      full_name,
      username,
      avatar_url
    `);

  const { data: customers } = await supabase
    .from('customers')
    .select('user_id, email, plan');

  const { data: overrides } = await supabase
    .from('user_limit_overrides')
    .select('*');

  // Get today's generation stats
  const today = new Date().toISOString().split('T')[0];
  const { data: todayStats } = await supabase
    .from('user_generation_stats')
    .select('user_id, previews_generated, cost_incurred_usd')
    .eq('generation_date', today);

  // Get monthly stats
  const monthStart = new Date();
  monthStart.setDate(1);
  const { data: monthlyStats } = await supabase
    .from('user_generation_stats')
    .select('user_id, previews_generated, cost_incurred_usd')
    .gte('generation_date', monthStart.toISOString().split('T')[0]);

  // Combine user data
  const enrichedUsers = users?.map(user => {
    const customer = customers?.find(c => c.user_id === user.id);
    const override = overrides?.find(o => o.user_id === user.id);
    const todayStat = todayStats?.filter(s => s.user_id === user.id);
    const monthlyStat = monthlyStats?.filter(s => s.user_id === user.id);

    const todayUsage = todayStat?.reduce((sum, s) => sum + (s.previews_generated || 0), 0) || 0;
    const monthlyUsage = monthlyStat?.reduce((sum, s) => sum + (s.previews_generated || 0), 0) || 0;
    const todayCost = todayStat?.reduce((sum, s) => sum + (s.cost_incurred_usd || 0), 0) || 0;
    const monthlyCost = monthlyStat?.reduce((sum, s) => sum + (s.cost_incurred_usd || 0), 0) || 0;

    return {
      ...user,
      email: customer?.email,
      plan: customer?.plan || 'free',
      override,
      todayUsage,
      monthlyUsage,
      todayCost,
      monthlyCost,
      isBlocked: override?.is_blocked || false
    };
  }) || [];

  // Calculate system-wide stats
  const totalUsers = enrichedUsers.length;
  const activeUsers = enrichedUsers.filter(u => u.todayUsage > 0).length;
  const blockedUsers = enrichedUsers.filter(u => u.isBlocked).length;
  const totalTodayGenerations = enrichedUsers.reduce((sum, u) => sum + u.todayUsage, 0);
  const totalTodayCost = enrichedUsers.reduce((sum, u) => sum + u.todayCost, 0);
  const totalMonthlyGenerations = enrichedUsers.reduce((sum, u) => sum + u.monthlyUsage, 0);
  const totalMonthlyCost = enrichedUsers.reduce((sum, u) => sum + u.monthlyCost, 0);

  // Get recent admin actions
  const { data: recentActions } = await supabase
    .from('admin_action_logs')
    .select(`
      *,
      admin:admin_user_id(full_name),
      target:target_user_id(full_name)
    `)
    .order('created_at', { ascending: false })
    .limit(20);

  return {
    systemControls: systemControls?.reduce((acc, control) => {
      acc[control.setting_key] = control.setting_value;
      return acc;
    }, {}),
    templates,
    users: enrichedUsers,
    systemStats: {
      totalUsers,
      activeUsers,
      blockedUsers,
      totalTodayGenerations,
      totalTodayCost,
      totalMonthlyGenerations,
      totalMonthlyCost
    },
    recentActions
  };
}

async function updateSystemControl(supabase: any, adminId: string, payload: any) {
  const { settingKey, settingValue, description } = payload;

  const { error } = await supabase
    .from('system_controls')
    .upsert({
      setting_key: settingKey,
      setting_value: settingValue,
      description,
      updated_by: adminId,
      updated_at: new Date().toISOString()
    });

  if (error) throw error;

  // Log admin action
  await logAdminAction(supabase, adminId, 'update_system_control', null, 'system_controls', {
    setting_key: settingKey,
    old_value: null,
    new_value: settingValue
  });

  return { success: true };
}

async function createLimitTemplate(supabase: any, adminId: string, payload: any) {
  const { error, data } = await supabase
    .from('limit_templates')
    .insert([payload])
    .select()
    .single();

  if (error) throw error;

  await logAdminAction(supabase, adminId, 'create_limit_template', null, 'limit_templates', {
    template_id: data.id,
    template_name: data.name
  });

  return { success: true, data };
}

async function updateLimitTemplate(supabase: any, adminId: string, payload: any) {
  const { id, ...updates } = payload;

  const { error, data } = await supabase
    .from('limit_templates')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;

  await logAdminAction(supabase, adminId, 'update_limit_template', null, 'limit_templates', {
    template_id: id,
    updates
  });

  return { success: true, data };
}

async function deleteLimitTemplate(supabase: any, adminId: string, payload: any) {
  const { id } = payload;

  const { error } = await supabase
    .from('limit_templates')
    .delete()
    .eq('id', id);

  if (error) throw error;

  await logAdminAction(supabase, adminId, 'delete_limit_template', null, 'limit_templates', {
    template_id: id
  });

  return { success: true };
}

async function setUserOverride(supabase: any, adminId: string, payload: any) {
  const { userId, ...overrideData } = payload;

  const { error, data } = await supabase
    .from('user_limit_overrides')
    .upsert({
      user_id: userId,
      ...overrideData,
      created_by: adminId
    })
    .select()
    .single();

  if (error) throw error;

  await logAdminAction(supabase, adminId, 'set_user_override', userId, 'user_limit_overrides', {
    override_data: overrideData
  });

  return { success: true, data };
}

async function removeUserOverride(supabase: any, adminId: string, payload: any) {
  const { userId } = payload;

  const { error } = await supabase
    .from('user_limit_overrides')
    .delete()
    .eq('user_id', userId);

  if (error) throw error;

  await logAdminAction(supabase, adminId, 'remove_user_override', userId, 'user_limit_overrides', {});

  return { success: true };
}

async function blockUser(supabase: any, adminId: string, payload: any) {
  const { userId, reason } = payload;

  const { error } = await supabase
    .from('user_limit_overrides')
    .upsert({
      user_id: userId,
      is_blocked: true,
      block_reason: reason,
      created_by: adminId
    });

  if (error) throw error;

  await logAdminAction(supabase, adminId, 'block_user', userId, 'user_limit_overrides', {
    reason
  });

  return { success: true };
}

async function unblockUser(supabase: any, adminId: string, payload: any) {
  const { userId } = payload;

  const { error } = await supabase
    .from('user_limit_overrides')
    .upsert({
      user_id: userId,
      is_blocked: false,
      block_reason: null,
      created_by: adminId
    });

  if (error) throw error;

  await logAdminAction(supabase, adminId, 'unblock_user', userId, 'user_limit_overrides', {});

  return { success: true };
}

async function emergencyStop(supabase: any, adminId: string) {
  const { error } = await supabase
    .from('system_controls')
    .upsert({
      setting_key: 'emergency_mode',
      setting_value: true,
      description: 'Emergency stop activated',
      updated_by: adminId
    });

  if (error) throw error;

  await logAdminAction(supabase, adminId, 'emergency_stop', null, 'system_controls', {
    activated_at: new Date().toISOString()
  });

  return { success: true };
}

async function emergencyResume(supabase: any, adminId: string) {
  const { error } = await supabase
    .from('system_controls')
    .upsert({
      setting_key: 'emergency_mode',
      setting_value: false,
      description: 'Emergency mode deactivated',
      updated_by: adminId
    });

  if (error) throw error;

  await logAdminAction(supabase, adminId, 'emergency_resume', null, 'system_controls', {
    deactivated_at: new Date().toISOString()
  });

  return { success: true };
}

async function getUserLimits(supabase: any, userId: string) {
  const { data, error } = await supabase
    .rpc('check_user_generation_limits', { p_user_id: userId });

  if (error) throw error;

  return data;
}

async function bulkApplyTemplate(supabase: any, adminId: string, payload: any) {
  const { templateId, userIds } = payload;

  const overrides = userIds.map((userId: string) => ({
    user_id: userId,
    template_id: templateId,
    created_by: adminId
  }));

  const { error } = await supabase
    .from('user_limit_overrides')
    .upsert(overrides);

  if (error) throw error;

  await logAdminAction(supabase, adminId, 'bulk_apply_template', null, 'user_limit_overrides', {
    template_id: templateId,
    user_count: userIds.length
  });

  return { success: true };
}

async function grantFullAccessYacov(supabase: any, adminId: string) {
  try {
    // Get the user ID for yacov@ygl.co.il
    const { data: userData, error: userError } = await supabase
      .from('auth.users')
      .select('id')
      .eq('email', 'yacov@ygl.co.il')
      .single();

    if (userError || !userData) {
      throw new Error('User yacov@ygl.co.il not found');
    }

    const yacovUserId = userData.id;

    // Ensure owner access
    await supabase
      .from('owner_config')
      .upsert({
        owner_user_id: yacovUserId,
        system_status: 'active',
        updated_at: new Date().toISOString()
      });

    // Grant all privileges
    const privileges = [
      'admin_full_access',
      'view_all_users',
      'manage_users',
      'delete_users',
      'view_content',
      'manage_content',
      'delete_content',
      'view_analytics',
      'manage_system_settings',
      'manage_api_keys',
      'view_audit_logs',
      'manage_developers',
      'view_financial_data',
      'manage_notifications'
    ];

    for (const privilege of privileges) {
      await supabase
        .from('user_privileges')
        .upsert({
          user_id: yacovUserId,
          privilege,
          is_active: true,
          expires_at: null,
          notes: 'Full access granted via admin function'
        });
    }

    // Remove any limit overrides
    await supabase
      .from('user_limit_overrides')
      .delete()
      .eq('user_id', yacovUserId);

    // Update customer record
    await supabase
      .from('customers')
      .upsert({
        user_id: yacovUserId,
        email: 'yacov@ygl.co.il',
        full_name: 'Yacov',
        plan: 'unlimited',
        automation_status: 'active'
      });

    // Log the action
    await logAdminAction(supabase, adminId, 'GRANT_FULL_ACCESS_YACOV', yacovUserId, 'all_system_resources', {
      email: 'yacov@ygl.co.il',
      action: 'Removed all security limits and granted full access',
      timestamp: new Date().toISOString()
    });

    return { success: true, message: 'Full access granted to yacov@ygl.co.il' };
  } catch (error) {
    console.error('Error granting full access to yacov:', error);
    throw error;
  }
}

async function logAdminAction(supabase: any, adminId: string, actionType: string, targetUserId: string | null, targetResource: string, actionDetails: any) {
  await supabase
    .from('admin_action_logs')
    .insert({
      admin_user_id: adminId,
      action_type: actionType,
      target_user_id: targetUserId,
      target_resource: targetResource,
      action_details: actionDetails
    });
}