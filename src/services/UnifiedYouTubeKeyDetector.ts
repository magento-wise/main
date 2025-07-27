import { supabase } from '@/integrations/supabase/client';

export interface YouTubeKeySource {
  id: string;
  api_key: string;
  source: 'platform_api_keys' | 'customers';
  status: 'active' | 'disabled' | 'error' | 'quota_exceeded' | 'failed';
  daily_quota_used?: number;
  daily_quota_limit?: number;
  error_count?: number;
  last_used_at?: string;
  priority?: number;
  provider?: string; // Added to track original provider name
  customer_id?: string; // Added for customers table keys
}

// All possible YouTube provider variations found in the database
const YOUTUBE_PROVIDER_VARIANTS = [
  'youtube',
  'youtube_v3', 
  'youtube_data',
  'youtube_api',
  'YouTube',
  'YouTube API',
  'YouTube Data API v3'
];

// Status mapping to normalize different status formats
const STATUS_MAPPING: Record<string, YouTubeKeySource['status']> = {
  // Platform API Keys statuses
  'active': 'active',
  'enabled': 'active',
  'working': 'active',
  'disabled': 'disabled',
  'error': 'error',
  'failed': 'failed',
  'quota_exceeded': 'quota_exceeded',
  // Fallback for unknown statuses
  'unknown': 'error'
};

export interface KeyDetectionResult {
  activeKeys: YouTubeKeySource[];
  totalKeys: YouTubeKeySource[];
  activeCount: number;
  failedCount: number;
  disabledCount: number;
}

/**
 * Unified YouTube Key Detector
 * Provides accurate detection of working YouTube API keys from multiple sources
 */
export class UnifiedYouTubeKeyDetector {
  
  /**
   * Get all working YouTube API keys from all sources
   */
  static async getAllWorkingKeys(): Promise<KeyDetectionResult> {
    const startTime = Date.now();
    console.log('🔍 UnifiedYouTubeKeyDetector: Starting comprehensive key detection...');
    
    try {
      // Get keys from platform_api_keys table with all provider variants
      console.log('📊 Querying platform_api_keys table...');
      const platformKeys = await this.getPlatformAPIKeys();
      console.log(`✅ Found ${platformKeys.length} keys in platform_api_keys table`);
      
      // Get keys from customers table (if any exist)
      console.log('👥 Querying customers table...');
      const customerKeys = await this.getCustomerAPIKeys();
      console.log(`✅ Found ${customerKeys.length} keys in customers table`);
      
      // Combine all keys
      const allKeys = [...platformKeys, ...customerKeys];
      console.log(`📋 Total keys found: ${allKeys.length}`);
      
      // Filter potentially active keys - include failed/error keys for validation
      // since database status might not reflect actual key functionality
      const potentiallyActiveKeys = allKeys.filter(key => {
        const hasValidKey = key.api_key && key.api_key.trim() !== '';
        const notPermanentlyDisabled = key.status !== 'disabled';
        
        if (!hasValidKey) {
          console.log(`⚠️ Excluding key ${key.id}: no API key`);
          return false;
        }
        
        if (!notPermanentlyDisabled) {
          console.log(`⚠️ Excluding key ${key.id}: permanently disabled`);
          return false;
        }
        
        // Include active, failed, and error keys for testing
        // since failed keys might actually work (database status could be stale)
        console.log(`✅ Including key ${key.id} for validation: status=${key.status}`);
        return true;
      });
      
      console.log(`🔍 Found ${potentiallyActiveKeys.length} potentially active keys to validate`);
      
      // Now validate keys that might work using diagnostic logic
      const activeKeys: YouTubeKeySource[] = [];
      
      for (const key of potentiallyActiveKeys) {
        try {
          console.log(`🧪 Testing key ${key.id} with diagnostic validation...`);
          const isWorking = await this.validateKey(key.api_key);
          
          if (isWorking) {
            console.log(`✅ Key ${key.id} passed validation - marking as active`);
            // Update the key status to reflect it's actually working
            key.status = 'active';
            activeKeys.push(key);
          } else {
            console.log(`❌ Key ${key.id} failed validation - keeping as ${key.status}`);
            // IMPORTANT: If validation failed due to quota, the key is still valid
            // Use DiagnosticAlignment to get more detailed error information
            try {
              const { DiagnosticAlignment } = await import('./DiagnosticAlignment');
              const diagnosticResult = await DiagnosticAlignment.validateKeyUsingDiagnosticLogic(key.api_key);
              
              // If diagnostic shows quota error, the key is valid but quota-limited
              const isQuotaLimited = diagnosticResult.lastError && (
                diagnosticResult.lastError.includes('quota') || 
                diagnosticResult.lastError.includes('exceeded') ||
                diagnosticResult.errorCode === 403
              );
              
              if (isQuotaLimited && diagnosticResult.validationDetails.formatValid) {
                console.log(`🟡 Key ${key.id} is quota-limited but VALID - updating status and including in active keys`);
                key.status = 'quota_exceeded';
                activeKeys.push(key);
              } else {
                console.log(`❌ Key ${key.id} failed validation - actual failure, not quota issue`);
              }
            } catch (diagError) {
              console.error(`❌ Error running diagnostic validation for key ${key.id}:`, diagError);
            }
          }
          
          // Small delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 500));
          
        } catch (error) {
          console.error(`❌ Error validating key ${key.id}:`, error);
        }
      }
      
      const failedKeys = allKeys.filter(key => key.status === 'failed');
      const disabledKeys = allKeys.filter(key => key.status === 'disabled');
      const errorKeys = allKeys.filter(key => key.status === 'error');
      const quotaExceededKeys = allKeys.filter(key => key.status === 'quota_exceeded');
      
      const result: KeyDetectionResult = {
        activeKeys,
        totalKeys: allKeys,
        activeCount: activeKeys.length,
        failedCount: failedKeys.length,
        disabledCount: disabledKeys.length
      };
      
      const detectionTime = Date.now() - startTime;
      
      console.log('🎯 FINAL KEY DETECTION RESULTS:', {
        '🟢 Active Keys': result.activeCount,
        '🔴 Failed Keys': result.failedCount,
        '⚫ Disabled Keys': result.disabledCount,
        '❌ Error Keys': errorKeys.length,
        '📊 Quota Exceeded': quotaExceededKeys.length,
        '📋 Total Keys': result.totalKeys.length,
        '⏱️ Detection Time': `${detectionTime}ms`,
        '📍 Sources': {
          platform_api_keys: platformKeys.length,
          customers: customerKeys.length
        }
      });
      
      // Log detailed breakdown for debugging
      if (result.activeCount === 0 && result.totalKeys.length > 0) {
        console.warn('⚠️ WARNING: Found keys but none are active! Breakdown:');
        result.totalKeys.forEach(key => {
          console.warn(`  - Key ${key.id}: status=${key.status}, source=${key.source}, provider=${key.provider}`);
        });
      }
      
      return result;
      
    } catch (error) {
      console.error('❌ UnifiedYouTubeKeyDetector critical error:', error);
      console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
      throw error;
    }
  }
  
  /**
   * Get YouTube keys from platform_api_keys table with all provider variants
   */
  private static async getPlatformAPIKeys(): Promise<YouTubeKeySource[]> {
    console.log('🔍 Searching platform_api_keys with provider variants:', YOUTUBE_PROVIDER_VARIANTS);
    
    try {
      // Query with all possible YouTube provider variants
      const { data, error } = await supabase
        .from('platform_api_keys')
        .select('*')
        .in('provider', YOUTUBE_PROVIDER_VARIANTS)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error querying platform_api_keys:', error);
        throw error;
      }
      
      console.log(`📊 Raw platform_api_keys query returned ${data?.length || 0} records`);
      
      if (data && data.length > 0) {
        console.log('📋 Platform keys breakdown by provider:');
        const providerCounts = data.reduce((acc, key) => {
          acc[key.provider] = (acc[key.provider] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);
        console.log(providerCounts);
      }
      
      return (data || []).map(key => {
        // Normalize status using mapping
        const normalizedStatus = STATUS_MAPPING[key.status?.toLowerCase()] || 'error';
        
        console.log(`🔑 Processing platform key ${key.id}: provider=${key.provider}, status=${key.status} -> ${normalizedStatus}`);
        
        return {
          id: key.id,
          api_key: key.api_key,
          source: 'platform_api_keys' as const,
          status: normalizedStatus,
          daily_quota_used: key.daily_quota_used,
          daily_quota_limit: key.daily_quota_limit,
          error_count: key.error_count,
          last_used_at: key.last_used_at,
          priority: key.priority,
          provider: key.provider
        };
      });
      
    } catch (error) {
      console.error('❌ Critical error in getPlatformAPIKeys:', error);
      throw error;
    }
  }
  
  /**
   * Get YouTube keys from customers table
   */
  private static async getCustomerAPIKeys(): Promise<YouTubeKeySource[]> {
    try {
      console.log('👥 Querying customers table for youtube_api_key...');
      
      const { data, error } = await supabase
        .from('customers')
        .select('id, user_id, youtube_api_key')
        .not('youtube_api_key', 'is', null)
        .neq('youtube_api_key', '');

      if (error) {
        console.error('❌ Error querying customers table:', error);
        // Don't throw error for customers table - it's optional
        console.log('⚠️ Continuing without customer keys due to query error');
        return [];
      }
      
      console.log(`📊 Raw customers query returned ${data?.length || 0} records with YouTube keys`);
      
      return (data || []).map(customer => {
        console.log(`👤 Processing customer key ${customer.id}: user_id=${customer.user_id}`);
        
        return {
          id: customer.id,
          api_key: customer.youtube_api_key,
          source: 'customers' as const,
          status: 'active' as const, // Assume active if present in customers table
          daily_quota_used: 0,
          daily_quota_limit: 10000,
          error_count: 0,
          last_used_at: null,
          priority: 1,
          provider: 'youtube_customer',
          customer_id: customer.user_id
        };
      });
      
    } catch (error) {
      console.error('❌ Exception in getCustomerAPIKeys:', error);
      console.log('⚠️ Returning empty array for customer keys due to exception');
      return [];
    }
  }
  
  /**
   * Validate a specific API key using comprehensive diagnostic logic
   * Now aligned with Full Diagnostic tool for consistent results
   */
  static async validateKey(apiKey: string): Promise<boolean> {
    if (!apiKey || apiKey.trim() === '') {
      console.log('❌ Key validation failed: empty or null key');
      return false;
    }
    
    try {
      // Use DiagnosticAlignment for comprehensive validation
      const { DiagnosticAlignment } = await import('./DiagnosticAlignment');
      const diagnosticResult = await DiagnosticAlignment.validateKeyUsingDiagnosticLogic(apiKey);
      
      console.log(`🔬 Diagnostic validation result: ${diagnosticResult.testsPassed}/${diagnosticResult.totalTests} tests passed, isWorking: ${diagnosticResult.isWorking}`);
      
      return diagnosticResult.isWorking;
      
    } catch (error) {
      console.error('❌ Error in diagnostic validation, falling back to basic validation:', error);
      
      // Fallback to basic validation if diagnostic fails
      const trimmedKey = apiKey.trim();
      
      // YouTube API keys are typically 39 characters long and start with 'AIza'
      if (trimmedKey.length !== 39 || !trimmedKey.startsWith('AIza')) {
        console.log(`❌ Key validation failed: invalid format (length: ${trimmedKey.length}, starts with: ${trimmedKey.substring(0, 4)})`);
        return false;
      }
      
      console.log('✅ Key passed basic format validation (fallback)');
      return true;
    }
  }
  
  /**
   * Get status of a specific key
   */
  static async getKeyStatus(apiKey: string): Promise<YouTubeKeySource['status']> {
    try {
      console.log(`🔍 Getting status for key: ${apiKey?.substring(0, 10)}...`);
      
      const result = await this.getAllWorkingKeys();
      const key = result.totalKeys.find(k => k.api_key === apiKey);
      
      if (!key) {
        console.log('❌ Key not found in any source');
        return 'error';
      }
      
      console.log(`✅ Key found in ${key.source} with status: ${key.status}`);
      return key.status;
      
    } catch (error) {
      console.error('❌ Error getting key status:', error);
      return 'error';
    }
  }
  
  /**
   * Compare detection results with diagnostic system for validation
   */
  static async compareWithDiagnostic(): Promise<{
    isAligned: boolean;
    consistencyPercentage: number;
    rotationKeys: number;
    diagnosticKeys: number;
    discrepancies: any[];
    recommendations: string[];
  }> {
    try {
      console.log('🔍 Comparing UnifiedYouTubeKeyDetector with DiagnosticAlignment...');
      
      const { DiagnosticAlignment } = await import('./DiagnosticAlignment');
      const comparison = await DiagnosticAlignment.compareRotationWithDiagnostic();
      const alignmentSummary = await DiagnosticAlignment.getAlignmentSummary();
      
      return {
        isAligned: alignmentSummary.isAligned,
        consistencyPercentage: comparison.overallConsistency,
        rotationKeys: comparison.rotationSystemKeys,
        diagnosticKeys: comparison.diagnosticSystemKeys,
        discrepancies: comparison.discrepancies,
        recommendations: alignmentSummary.recommendations
      };
      
    } catch (error) {
      console.error('❌ Error comparing with diagnostic system:', error);
      return {
        isAligned: false,
        consistencyPercentage: 0,
        rotationKeys: 0,
        diagnosticKeys: 0,
        discrepancies: [],
        recommendations: [`Error comparing systems: ${error instanceof Error ? error.message : 'Unknown error'}`]
      };
    }
  }

  /**
   * Get detailed summary for debugging and comparison with diagnostic tools
   */
  static async getDetectionSummary(): Promise<{
    summary: string;
    details: {
      platformKeys: number;
      customerKeys: number;
      activeKeys: number;
      totalKeys: number;
      providerBreakdown: Record<string, number>;
      statusBreakdown: Record<string, number>;
    };
    timestamp: string;
    diagnosticAlignment?: {
      isAligned: boolean;
      consistencyPercentage: number;
      recommendations: string[];
    };
  }> {
    try {
      const result = await this.getAllWorkingKeys();
      
      // Calculate provider breakdown
      const providerBreakdown = result.totalKeys.reduce((acc, key) => {
        const provider = key.provider || 'unknown';
        acc[provider] = (acc[provider] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      // Calculate status breakdown
      const statusBreakdown = result.totalKeys.reduce((acc, key) => {
        acc[key.status] = (acc[key.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      const platformKeys = result.totalKeys.filter(k => k.source === 'platform_api_keys').length;
      const customerKeys = result.totalKeys.filter(k => k.source === 'customers').length;
      
      const summary = `Found ${result.activeCount} active YouTube keys out of ${result.totalKeys.length} total keys (${platformKeys} from platform_api_keys, ${customerKeys} from customers)`;
      
      // Get diagnostic alignment info (optional, don't fail if it errors)
      let diagnosticAlignment;
      try {
        const { DiagnosticAlignment } = await import('./DiagnosticAlignment');
        const alignmentSummary = await DiagnosticAlignment.getAlignmentSummary();
        diagnosticAlignment = {
          isAligned: alignmentSummary.isAligned,
          consistencyPercentage: alignmentSummary.consistencyPercentage,
          recommendations: alignmentSummary.recommendations
        };
      } catch (error) {
        console.warn('⚠️ Could not get diagnostic alignment info:', error);
      }
      
      return {
        summary,
        details: {
          platformKeys,
          customerKeys,
          activeKeys: result.activeCount,
          totalKeys: result.totalKeys.length,
          providerBreakdown,
          statusBreakdown
        },
        timestamp: new Date().toISOString(),
        diagnosticAlignment
      };
      
    } catch (error) {
      console.error('❌ Error generating detection summary:', error);
      throw error;
    }
  }
}