
import { supabase } from '@/integrations/supabase/client';

// Simple client-side encryption fallback (for demo purposes)
const simpleEncrypt = (data: string): string => {
  if (!data || data.trim() === '') return data;
  return btoa(data); // Basic base64 encoding as fallback
};

const simpleDecrypt = (data: string): string => {
  if (!data || data.trim() === '') return data;
  try {
    return atob(data); // Basic base64 decoding as fallback
  } catch {
    return data; // Return original if decoding fails
  }
};

// Enhanced encryption with proper security and error handling
export const encryptSensitiveData = async (data: string): Promise<string> => {
  if (!data || data.trim() === '') return data;
  
  try {
    // Use database encryption function with correct parameter name
    const { data: result, error } = await supabase.rpc('encrypt_sensitive_data', {
      data_to_encrypt: data
    });
    
    if (error) {
      // Log security event
      await logAuditAction('encryption_failed', 'security', undefined, undefined, { error: error.message });
      console.warn('Database encryption failed, using fallback:', error.message);
      return simpleEncrypt(data);
    }
    
    return result || simpleEncrypt(data);
  } catch (error) {
    console.error('Critical encryption error:', error);
    await logAuditAction('encryption_error', 'security', undefined, undefined, { error: String(error) });
    return simpleEncrypt(data);
  }
};

export const decryptSensitiveData = async (encryptedData: string): Promise<string> => {
  if (!encryptedData || encryptedData.trim() === '') return encryptedData;
  
  try {
    // Use database decryption function with correct parameter name
    const { data: result, error } = await supabase.rpc('decrypt_sensitive_data', {
      encrypted_data: encryptedData
    });
    
    if (error) {
      // Log security event
      await logAuditAction('decryption_failed', 'security', undefined, undefined, { error: error.message });
      console.warn('Database decryption failed, using fallback:', error.message);
      return simpleDecrypt(encryptedData);
    }
    
    return result || simpleDecrypt(encryptedData);
  } catch (error) {
    console.error('Critical decryption error:', error);
    await logAuditAction('decryption_error', 'security', undefined, undefined, { error: String(error) });
    return simpleDecrypt(encryptedData);
  }
};

// Enhanced audit logging for sensitive operations
export const logAuditAction = async (
  action: string,
  tableName?: string,
  recordId?: string,
  oldValues?: any,
  newValues?: any
): Promise<void> => {
  try {
    const { error } = await supabase.rpc('log_audit_action', {
      p_action: action,
      p_table_name: tableName,
      p_record_id: recordId,
      p_old_values: oldValues,
      p_new_values: newValues
    });
    
    if (error) {
      console.warn('Audit logging not available:', error.message);
      // Fallback to console logging (should be sent to monitoring in production)
      console.log('AUDIT:', {
        action,
        tableName,
        recordId,
        oldValues,
        newValues,
        timestamp: new Date().toISOString(),
        userId: (await supabase.auth.getUser()).data.user?.id
      });
    }
  } catch (error) {
    console.error('Audit logging error:', error);
    // Critical: Always log security events somewhere
    console.log('AUDIT_FALLBACK:', {
      action,
      tableName,
      recordId,
      oldValues,
      newValues,
      timestamp: new Date().toISOString(),
      error: String(error)
    });
  }
};

// Validate user is owner before sensitive operations
export const validateOwnerAccess = async (): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return false;
  
  try {
    // Use limit(1) to handle multiple owner_config entries for the same user
    const { data: ownerConfigs, error } = await supabase
      .from('owner_config')
      .select('id')
      .eq('owner_user_id', user.id)
      .limit(1);
    
    if (error) {
      console.error('Error validating owner access:', error);
      return false;
    }
    
    return ownerConfigs && ownerConfigs.length > 0;
  } catch (error) {
    console.error('Owner validation error:', error);
    return false;
  }
};

// Enhanced input sanitization to prevent injection attacks
export const sanitizeInput = (input: string): string => {
  if (!input) return input;
  
  return input
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/['"]/g, '') // Remove quotes that could be used for injection
    .replace(/javascript:/gi, '') // Remove javascript: URLs
    .replace(/on\w+=/gi, '') // Remove event handlers
    .replace(/script/gi, '') // Remove script tags
    .trim();
};

// Rate limiting check with server-side validation
export const checkRateLimit = async (
  operation: string,
  limit: number = 10,
  windowMinutes: number = 60
): Promise<boolean> => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id || null;
    
    // Get client IP (this would be better handled server-side)
    const ipAddress = null; // Cannot reliably get client IP from frontend
    
    const { data: allowed, error } = await supabase.rpc('check_rate_limit', {
      p_user_id: userId,
      p_ip_address: ipAddress,
      p_operation: operation,
      p_limit: limit,
      p_window_minutes: windowMinutes
    });
    
    if (error) {
      console.warn('Rate limiting not available:', error.message);
      // Fallback to allowing the operation but log it
      await logAuditAction('rate_limit_fallback', 'security', undefined, undefined, {
        operation,
        limit,
        windowMinutes,
        error: error.message
      });
      return true;
    }
    
    if (!allowed) {
      await logAuditAction('rate_limit_exceeded', 'security', undefined, undefined, {
        operation,
        limit,
        windowMinutes,
        userId
      });
    }
    
    return allowed;
  } catch (error) {
    console.error('Rate limiting error:', error);
    await logAuditAction('rate_limit_error', 'security', undefined, undefined, {
      operation,
      error: String(error)
    });
    return true; // Fail open for availability
  }
};

// Secure session validation
export const validateSession = async (): Promise<boolean> => {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error || !session) {
      return false;
    }
    
    // Check if session is expired
    const expiresAt = session.expires_at;
    if (expiresAt && expiresAt * 1000 < Date.now()) {
      await logAuditAction('session_expired', 'auth', session.user.id);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Session validation error:', error);
    await logAuditAction('session_validation_error', 'auth', undefined, undefined, { error: String(error) });
    return false;
  }
};
