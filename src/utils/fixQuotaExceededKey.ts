import { supabase } from '@/integrations/supabase/client';

/**
 * Fix quota exceeded YouTube API key status
 * This function properly marks a key as quota exceeded and excludes it from rotation
 */
export async function fixQuotaExceededKey(keyId: string): Promise<{
  success: boolean;
  message: string;
  keyStatus?: any;
}> {
  try {
    console.log(`🔧 Fixing quota exceeded key: ${keyId}`);

    // First, get the current key status
    const { data: currentKey, error: fetchError } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('id', keyId)
      .eq('provider', 'youtube')
      .single();

    if (fetchError || !currentKey) {
      return {
        success: false,
        message: `Key not found: ${fetchError?.message || 'Unknown error'}`
      };
    }

    console.log(`📊 Current key status: ${currentKey.status}, quota: ${currentKey.daily_quota_used}/${currentKey.daily_quota_limit}`);

    // Update the key to properly reflect quota exceeded status
    const { data: updatedKey, error: updateError } = await supabase
      .from('platform_api_keys')
      .update({
        status: 'quota_exceeded',
        rotation_status: 'excluded',
        daily_quota_used: currentKey.daily_quota_limit, // Mark as fully used
        last_error_at: new Date().toISOString(),
        last_error: 'Daily quota exceeded - auto-updated by diagnostic',
        quota_exceeded: true,
        notes: 'Quota exceeded - rotation system will skip this key until quota reset',
        updated_at: new Date().toISOString()
      })
      .eq('id', keyId)
      .eq('provider', 'youtube')
      .select()
      .single();

    if (updateError) {
      console.error('❌ Error updating key status:', updateError);
      return {
        success: false,
        message: `Failed to update key: ${updateError.message}`
      };
    }

    console.log(`✅ Successfully fixed key ${keyId}: status=${updatedKey.status}, rotation_status=${updatedKey.rotation_status}`);

    return {
      success: true,
      message: `Key ${keyId} has been properly marked as quota exceeded and excluded from rotation`,
      keyStatus: updatedKey
    };

  } catch (error: any) {
    console.error('❌ Error in fixQuotaExceededKey:', error);
    return {
      success: false,
      message: `Unexpected error: ${error.message}`
    };
  }
}

/**
 * Reset quota for a specific key (useful when quota resets daily)
 */
export async function resetKeyQuota(keyId: string): Promise<{
  success: boolean;
  message: string;
  keyStatus?: any;
}> {
  try {
    console.log(`🔄 Resetting quota for key: ${keyId}`);

    const { data: updatedKey, error: updateError } = await supabase
      .from('platform_api_keys')
      .update({
        status: 'active',
        rotation_status: 'in_use',
        daily_quota_used: 0,
        error_count: 0,
        last_error_at: null,
        last_error: null,
        quota_exceeded: false,
        notes: 'Quota reset - key reactivated for rotation',
        updated_at: new Date().toISOString()
      })
      .eq('id', keyId)
      .eq('provider', 'youtube')
      .select()
      .single();

    if (updateError) {
      console.error('❌ Error resetting key quota:', updateError);
      return {
        success: false,
        message: `Failed to reset quota: ${updateError.message}`
      };
    }

    console.log(`✅ Successfully reset quota for key ${keyId}`);

    return {
      success: true,
      message: `Key ${keyId} quota has been reset and reactivated`,
      keyStatus: updatedKey
    };

  } catch (error: any) {
    console.error('❌ Error in resetKeyQuota:', error);
    return {
      success: false,
      message: `Unexpected error: ${error.message}`
    };
  }
}

/**
 * Get key status and health information
 */
export async function getKeyStatus(keyId: string): Promise<{
  success: boolean;
  message: string;
  keyStatus?: any;
}> {
  try {
    const { data: key, error } = await supabase
      .from('platform_api_keys')
      .select('*')
      .eq('id', keyId)
      .eq('provider', 'youtube')
      .single();

    if (error || !key) {
      return {
        success: false,
        message: `Key not found: ${error?.message || 'Unknown error'}`
      };
    }

    const quotaPercentage = (key.daily_quota_used / key.daily_quota_limit) * 100;
    const healthStatus = key.status === 'active' && quotaPercentage < 90 ? 'healthy' : 
                        key.status === 'quota_exceeded' ? 'quota_exceeded' : 'unhealthy';

    return {
      success: true,
      message: `Key status retrieved successfully`,
      keyStatus: {
        ...key,
        quota_percentage: quotaPercentage,
        health_status: healthStatus
      }
    };

  } catch (error: any) {
    console.error('❌ Error in getKeyStatus:', error);
    return {
      success: false,
      message: `Unexpected error: ${error.message}`
    };
  }
} 