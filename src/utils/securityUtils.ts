
import { supabase } from '@/integrations/supabase/client';

// Utility functions for handling sensitive data
export const encryptSensitiveData = async (data: string): Promise<string> => {
  if (!data || data.trim() === '') return data;
  
  const { data: result, error } = await supabase.rpc('encrypt_sensitive_data', {
    data: data
  });
  
  if (error) {
    console.error('Error encrypting data:', error);
    throw error;
  }
  
  return result;
};

export const decryptSensitiveData = async (encryptedData: string): Promise<string> => {
  if (!encryptedData || encryptedData.trim() === '') return encryptedData;
  
  const { data: result, error } = await supabase.rpc('decrypt_sensitive_data', {
    encrypted_data: encryptedData
  });
  
  if (error) {
    console.error('Error decrypting data:', error);
    throw error;
  }
  
  return result;
};

// Log audit actions for sensitive operations
export const logAuditAction = async (
  action: string,
  tableName?: string,
  recordId?: string,
  oldValues?: any,
  newValues?: any
) => {
  const { error } = await supabase.rpc('log_audit_action', {
    p_action: action,
    p_table_name: tableName,
    p_record_id: recordId,
    p_old_values: oldValues,
    p_new_values: newValues
  });
  
  if (error) {
    console.error('Error logging audit action:', error);
  }
};

// Validate user is owner before sensitive operations
export const validateOwnerAccess = async (): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return false;
  
  const { data: ownerConfig, error } = await supabase
    .from('owner_config')
    .select('id')
    .eq('owner_user_id', user.id)
    .maybeSingle();
  
  if (error) {
    console.error('Error validating owner access:', error);
    return false;
  }
  
  return !!ownerConfig;
};

// Sanitize input data to prevent injection attacks
export const sanitizeInput = (input: string): string => {
  if (!input) return input;
  
  return input
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/['"]/g, '') // Remove quotes that could be used for injection
    .trim();
};
