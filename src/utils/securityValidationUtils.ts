
import { supabase } from '@/integrations/supabase/client';
import { logAuditAction } from './securityUtils';

export interface SecurityValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  severity: 'low' | 'medium' | 'high' | 'critical';
}

// Validate WordPress URL format and security
export const validateWordPressUrl = (url: string): SecurityValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  if (!url) {
    return {
      isValid: false,
      errors: ['WordPress URL is required'],
      warnings: [],
      severity: 'high'
    };
  }

  // URL format validation
  try {
    const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
    
    // Security checks
    if (urlObj.protocol === 'http:') {
      warnings.push('Using HTTP instead of HTTPS may expose credentials');
    }
    
    if (urlObj.hostname === 'localhost' || urlObj.hostname.startsWith('127.')) {
      warnings.push('Localhost URLs may not be accessible from our servers');
    }
    
    if (urlObj.port && !['80', '443', '8080', '8443'].includes(urlObj.port)) {
      warnings.push('Non-standard ports may be blocked by firewalls');
    }
    
  } catch (error) {
    errors.push('Invalid URL format');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    severity: errors.length > 0 ? 'high' : warnings.length > 0 ? 'medium' : 'low'
  };
};

// Validate WordPress credentials strength
export const validateWordPressCredentials = (username: string, password: string): SecurityValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  if (!username) {
    errors.push('WordPress username is required');
  } else {
    if (username.length < 3) {
      warnings.push('Username is very short');
    }
    if (username === 'admin') {
      warnings.push('Using "admin" as username is not recommended for security');
    }
  }
  
  if (!password) {
    errors.push('WordPress password is required');
  } else {
    if (password.length < 8) {
      warnings.push('Password should be at least 8 characters long');
    }
    if (!/[A-Z]/.test(password)) {
      warnings.push('Password should contain uppercase letters');
    }
    if (!/[a-z]/.test(password)) {
      warnings.push('Password should contain lowercase letters');
    }
    if (!/[0-9]/.test(password)) {
      warnings.push('Password should contain numbers');
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
      warnings.push('Password should contain special characters');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    severity: errors.length > 0 ? 'high' : warnings.length > 2 ? 'medium' : 'low'
  };
};

// Check if user has permission to access customer data
export const validateCustomerAccess = async (customerId: string): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return false;

    // Check if user owns this customer record
    const { data: customer, error } = await supabase
      .from('customers')
      .select('user_id')
      .eq('id', customerId)
      .single();

    if (error || !customer) return false;

    const hasAccess = customer.user_id === user.id;
    
    // Log access attempt
    await logAuditAction(
      hasAccess ? 'CUSTOMER_ACCESS_GRANTED' : 'CUSTOMER_ACCESS_DENIED',
      'customers',
      customerId,
      undefined,
      { requested_by: user.id, owner_id: customer.user_id }
    );

    return hasAccess;
  } catch (error) {
    console.error('Error validating customer access:', error);
    return false;
  }
};

// Validate article access permissions
export const validateArticleAccess = async (articleId: string): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return false;

    // Check if user owns the customer that owns this article
    const { data: article, error } = await supabase
      .from('articles')
      .select(`
        id,
        customer_id,
        customers!inner(user_id)
      `)
      .eq('id', articleId)
      .single();

    if (error || !article) return false;

    const hasAccess = article.customers.user_id === user.id;
    
    // Log access attempt
    await logAuditAction(
      hasAccess ? 'ARTICLE_ACCESS_GRANTED' : 'ARTICLE_ACCESS_DENIED',
      'articles',
      articleId,
      undefined,
      { requested_by: user.id, customer_id: article.customer_id }
    );

    return hasAccess;
  } catch (error) {
    console.error('Error validating article access:', error);
    return false;
  }
};

// Check overall security health using database function
export const checkSecurityHealth = async (): Promise<any> => {
  try {
    const { data, error } = await supabase.rpc('check_security_health');
    
    if (error) {
      console.error('Security health check failed:', error);
      return null;
    }
    
    return data;
  } catch (error) {
    console.error('Security health check error:', error);
    return null;
  }
};

// Run comprehensive security audit
export const runSecurityAudit = async (): Promise<any> => {
  try {
    const { data, error } = await supabase.rpc('run_security_audit');
    
    if (error) {
      console.error('Security audit failed:', error);
      return null;
    }
    
    return data;
  } catch (error) {
    console.error('Security audit error:', error);
    return null;
  }
};

// Rate limiting for sensitive operations
const operationCounts = new Map<string, { count: number; resetTime: number }>();
const OPERATION_LIMITS = {
  'wordpress_connection_test': { max: 10, window: 300000 }, // 10 tests per 5 minutes
  'article_publish': { max: 50, window: 3600000 }, // 50 publishes per hour
  'settings_update': { max: 100, window: 3600000 } // 100 updates per hour
};

export const checkOperationRateLimit = (operation: keyof typeof OPERATION_LIMITS, userId: string): boolean => {
  const key = `${operation}:${userId}`;
  const limit = OPERATION_LIMITS[operation];
  const now = Date.now();
  
  const current = operationCounts.get(key);
  
  if (!current || now > current.resetTime) {
    operationCounts.set(key, { count: 1, resetTime: now + limit.window });
    return true;
  }
  
  if (current.count >= limit.max) {
    return false;
  }
  
  current.count++;
  return true;
};
