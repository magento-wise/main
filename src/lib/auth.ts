import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'manager' | 'salesperson';
  department?: string;
  phone?: string;
  avatar_url?: string;
  is_active: boolean;
  last_login_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  domain?: string;
  settings: Record<string, any>;
  subscription_plan: 'basic' | 'pro' | 'enterprise';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserOrganization {
  id: string;
  user_id: string;
  organization_id: string;
  role: 'owner' | 'admin' | 'manager' | 'member';
  permissions: Record<string, any>;
  joined_at: string;
}

export interface Permission {
  name: string;
  resource: string;
  action: string;
}

// Authentication functions
export const signIn = async (email: string, password: string) => {
  // Special handling for admin user
  if (email === 'yacov@ygl.co.il') {
    try {
      // Try admin auth endpoint first
      const response = await fetch(`${supabaseUrl}/functions/v1/admin-auth`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseAnonKey}`
        },
        body: JSON.stringify({
          email,
          password,
          action: 'login'
        })
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Set session manually
          await supabase.auth.setSession(result.session);
          return result;
        }
      }
    } catch (error) {
      console.warn('Admin auth endpoint failed, falling back to regular auth:', error);
    }
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;

  // Log the login
  if (data.user) {
    await logAuditEvent({
      action: 'LOGIN',
      resource_type: 'auth',
      success: true,
    });
  }

  return data;
};

export const signUp = async (email: string, password: string, fullName: string) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  });

  if (error) throw error;
  return data;
};

export const signOut = async () => {
  await logAuditEvent({
    action: 'LOGOUT',
    resource_type: 'auth',
    success: true,
  });

  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

export const getCurrentUser = async (): Promise<User | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return null;

  const { data: userData, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) throw error;
  return userData;
};

export const getCurrentUserOrganizations = async (): Promise<(UserOrganization & { organization: Organization })[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return [];

  const { data, error } = await supabase
    .from('user_organizations')
    .select(`
      *,
      organization:organizations(*)
    `)
    .eq('user_id', user.id);

  if (error) throw error;
  return data || [];
};

export const getUserPermissions = async (organizationId: string): Promise<Permission[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return [];

  const { data, error } = await supabase
    .rpc('get_user_permissions', {
      user_uuid: user.id,
      org_uuid: organizationId,
    });

  if (error) throw error;
  return data || [];
};

export const hasPermission = async (organizationId: string, permissionName: string): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return false;

  const { data, error } = await supabase
    .rpc('has_permission', {
      user_uuid: user.id,
      org_uuid: organizationId,
      permission_name: permissionName,
    });

  if (error) throw error;
  return data || false;
};

// Role-based access control
export const checkRole = (userRole: string, requiredRoles: string[]): boolean => {
  return requiredRoles.includes(userRole);
};

export const checkPermission = (permissions: Permission[], resource: string, action: string): boolean => {
  return permissions.some(p => 
    p.resource === resource && (p.action === action || p.action === 'admin')
  );
};

// Audit logging
interface AuditEventParams {
  action: string;
  resource_type: string;
  resource_id?: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  success?: boolean;
  error_message?: string;
}

export const logAuditEvent = async (params: AuditEventParams) => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return;

  // Get user's current organization (assuming first one for now)
  const userOrgs = await getCurrentUserOrganizations();
  const organizationId = userOrgs[0]?.organization_id;

  if (!organizationId) return;

  const { error } = await supabase
    .rpc('log_audit_event', {
      p_user_id: user.id,
      p_organization_id: organizationId,
      p_action: params.action,
      p_resource_type: params.resource_type,
      p_resource_id: params.resource_id || null,
      p_old_values: params.old_values || null,
      p_new_values: params.new_values || null,
      p_success: params.success ?? true,
      p_error_message: params.error_message || null,
    });

  if (error) {
    console.error('Failed to log audit event:', error);
  }
};

// Session management
export const createSession = async (sessionToken: string, refreshToken?: string) => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return;

  const { error } = await supabase
    .from('user_sessions')
    .insert({
      user_id: user.id,
      session_token: sessionToken,
      refresh_token: refreshToken,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
    });

  if (error) throw error;
};

export const invalidateSession = async (sessionToken: string) => {
  const { error } = await supabase
    .from('user_sessions')
    .update({ is_active: false })
    .eq('session_token', sessionToken);

  if (error) throw error;
};

export const cleanupExpiredSessions = async () => {
  const { error } = await supabase
    .from('user_sessions')
    .update({ is_active: false })
    .lt('expires_at', new Date().toISOString());

  if (error) throw error;
};

// Password security
export const validatePasswordStrength = (password: string): {
  isValid: boolean;
  errors: string[];
} => {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('הסיסמה חייבת להכיל לפחות 8 תווים');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('הסיסמה חייבת להכיל לפחות אות גדולה אחת');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('הסיסמה חייבת להכיל לפחות אות קטנה אחת');
  }
  
  if (!/\d/.test(password)) {
    errors.push('הסיסמה חייבת להכיל לפחות ספרה אחת');
  }
  
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('הסיסמה חייבת להכיל לפחות תו מיוחד אחד');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  };
};

// Two-factor authentication helpers
export const enableTwoFactor = async () => {
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
  });

  if (error) throw error;
  return data;
};

export const verifyTwoFactor = async (factorId: string, challengeId: string, code: string) => {
  const { data, error } = await supabase.auth.mfa.verify({
    factorId,
    challengeId,
    code,
  });

  if (error) throw error;
  return data;
};

// Rate limiting helpers
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export const checkRateLimit = (key: string, maxAttempts: number, windowMs: number): boolean => {
  const now = Date.now();
  const record = rateLimitStore.get(key);
  
  if (!record || now > record.resetTime) {
    rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }
  
  if (record.count >= maxAttempts) {
    return false;
  }
  
  record.count++;
  return true;
};

export const clearRateLimit = (key: string) => {
  rateLimitStore.delete(key);
};
// Admin 
functions
export const isAdmin = async (): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return false;
  
  // Check if user is the main admin
  if (user.email === 'yacov@ygl.co.il') return true;
  
  // Check user metadata for admin role
  if (user.user_metadata?.role === 'admin') return true;
  
  // Check database for admin role
  try {
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();
    
    return userData?.role === 'admin';
  } catch {
    return false;
  }
};

export const checkAdminAccess = async (): Promise<void> => {
  const adminStatus = await isAdmin();
  if (!adminStatus) {
    throw new Error('Access denied. Admin privileges required.');
  }
};

export const getAdminDashboardData = async () => {
  await checkAdminAccess();
  
  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/admin-auth`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch admin dashboard data');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching admin dashboard data:', error);
    throw error;
  }
};

export const createUser = async (email: string, password: string, role: string = 'user') => {
  await checkAdminAccess();
  
  try {
    const response = await fetch(`${supabaseUrl}/functions/v1/admin-auth`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'create_user',
        newEmail: email,
        newPassword: password,
        role
      })
    });

    if (!response.ok) {
      throw new Error('Failed to create user');
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating user:', error);
    throw error;
  }
};