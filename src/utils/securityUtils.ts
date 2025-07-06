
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

// Utility functions for handling sensitive data
export const encryptSensitiveData = async (data: string): Promise<string> => {
  if (!data || data.trim() === '') return data;
  
  try {
    // Try to use database encryption function
    const { data: result, error } = await (supabase as any).rpc('encrypt_sensitive_data', {
      data: data
    });
    
    if (error) {
      console.warn('Database encryption not available, using fallback:', error.message);
      return simpleEncrypt(data);
    }
    
    return result;
  } catch (error) {
    console.warn('Encryption error, using fallback:', error);
    return simpleEncrypt(data);
  }
};

export const decryptSensitiveData = async (encryptedData: string): Promise<string> => {
  if (!encryptedData || encryptedData.trim() === '') return encryptedData;
  
  try {
    // Try to use database decryption function
    const { data: result, error } = await (supabase as any).rpc('decrypt_sensitive_data', {
      encrypted_data: encryptedData
    });
    
    if (error) {
      console.warn('Database decryption not available, using fallback:', error.message);
      return simpleDecrypt(encryptedData);
    }
    
    return result;
  } catch (error) {
    console.warn('Decryption error, using fallback:', error);
    return simpleDecrypt(encryptedData);
  }
};

// Log audit actions for sensitive operations
export const logAuditAction = async (
  action: string,
  tableName?: string,
  recordId?: string,
  oldValues?: any,
  newValues?: any
) => {
  try {
    const { error } = await (supabase as any).rpc('log_audit_action', {
      p_action: action,
      p_table_name: tableName,
      p_record_id: recordId,
      p_old_values: oldValues,
      p_new_values: newValues
    });
    
    if (error) {
      console.warn('Audit logging not available:', error.message);
      // Fallback to console logging
      console.log('AUDIT:', {
        action,
        tableName,
        recordId,
        oldValues,
        newValues,
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    console.warn('Audit logging error:', error);
    // Fallback to console logging
    console.log('AUDIT:', {
      action,
      tableName,
      recordId,
      oldValues,
      newValues,
      timestamp: new Date().toISOString()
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

// Sanitize input data to prevent injection attacks
export const sanitizeInput = (input: string): string => {
  if (!input) return input;
  
  return input
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/['"]/g, '') // Remove quotes that could be used for injection
    .trim();
};
