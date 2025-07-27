/**
 * Diagnostic Alignment Module
 * 
 * This module ensures that the YouTube API rotation system uses the same
 * validation logic as the Full Diagnostic tool for consistent results.
 */

import { supabase } from '@/integrations/supabase/client';

export interface DiagnosticResult {
  keyId: string;
  isWorking: boolean;
  quotaUsed: number;
  quotaLimit: number;
  lastError?: string;
  errorCode?: number;
  testsPassed: number;
  totalTests: number;
  validationDetails: {
    formatValid: boolean;
    basicChannelTest: boolean;
    searchTest: boolean;
    videosTest: boolean;
    playlistsTest: boolean;
    statsTest: boolean;
  };
}

export interface ComparisonResult {
  rotationSystemKeys: number;
  diagnosticSystemKeys: number;
  consistentKeys: number;
  inconsistentKeys: number;
  discrepancies: {
    keyId: string;
    rotationStatus: string;
    diagnosticStatus: string;
    reason: string;
  }[];
  overallConsistency: number; // percentage
}

/**
 * Diagnostic Alignment Service
 * Provides methods to validate keys using the same logic as the Full Diagnostic tool
 */
export class DiagnosticAlignment {
  
  /**
   * Validate a YouTube API key using the same comprehensive logic as the Full Diagnostic tool
   */
  static async validateKeyUsingDiagnosticLogic(apiKey: string): Promise<DiagnosticResult> {
    console.log(`🔬 DiagnosticAlignment: Starting comprehensive validation for key: ${apiKey.substring(0, 10)}...`);
    
    const result: DiagnosticResult = {
      keyId: apiKey.substring(0, 10) + '...',
      isWorking: false,
      quotaUsed: 0,
      quotaLimit: 10000,
      testsPassed: 0,
      totalTests: 6,
      validationDetails: {
        formatValid: false,
        basicChannelTest: false,
        searchTest: false,
        videosTest: false,
        playlistsTest: false,
        statsTest: false
      }
    };
    
    try {
      // Test 1: API Key Format Validation (same as diagnostic tool)
      console.log('🧪 Test 1: API key format validation...');
      const keyFormatValid = /^AIza[0-9A-Za-z_-]{35}$/.test(apiKey);
      result.validationDetails.formatValid = keyFormatValid;
      if (keyFormatValid) result.testsPassed++;
      
      if (!keyFormatValid) {
        result.lastError = 'Invalid API key format (should start with AIza and be 39 chars)';
        result.errorCode = 400;
        console.log('❌ Format validation failed');
        return result;
      }
      
      // Test 2: Basic Channel Request (same as diagnostic tool)
      console.log('🧪 Test 2: Basic channel request...');
      try {
        const response = await fetch(
          `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=UCBJycsmduvYEL83R_U4JriQ&key=${apiKey}`,
          { 
            method: 'GET',
            headers: { 'Accept': 'application/json' }
          }
        );
        
        const data = await response.json();
        
        if (response.ok && data.items && data.items.length > 0) {
          result.validationDetails.basicChannelTest = true;
          result.testsPassed++;
          console.log('✅ Basic channel test passed');
        } else {
          result.lastError = data.error?.message || 'Channel request failed';
          result.errorCode = response.status;
          console.log(`❌ Basic channel test failed: ${result.lastError}`);
        }
      } catch (error) {
        result.lastError = `Network error in channel test: ${error instanceof Error ? error.message : 'Unknown error'}`;
        result.errorCode = 0;
        console.log(`❌ Basic channel test error: ${result.lastError}`);
      }
      
      // Test 3: Search API Test (same as diagnostic tool)
      console.log('🧪 Test 3: Search API test...');
      try {
        const response = await fetch(
          `https://www.googleapis.com/youtube/v3/search?part=snippet&q=test&maxResults=1&key=${apiKey}`,
          { 
            method: 'GET',
            headers: { 'Accept': 'application/json' }
          }
        );
        
        const data = await response.json();
        
        if (response.ok && data.items) {
          result.validationDetails.searchTest = true;
          result.testsPassed++;
          console.log('✅ Search test passed');
        } else {
          if (!result.lastError) {
            result.lastError = data.error?.message || 'Search request failed';
            result.errorCode = response.status;
          }
          console.log(`❌ Search test failed: ${data.error?.message || 'Unknown error'}`);
        }
      } catch (error) {
        if (!result.lastError) {
          result.lastError = `Network error in search test: ${error instanceof Error ? error.message : 'Unknown error'}`;
          result.errorCode = 0;
        }
        console.log(`❌ Search test error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
      
      // Small delay between tests to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Test 4: Videos Endpoint Test (same as diagnostic tool)
      console.log('🧪 Test 4: Videos endpoint test...');
      try {
        const response = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=dQw4w9WgXcQ&key=${apiKey}`,
          { 
            method: 'GET',
            headers: { 'Accept': 'application/json' }
          }
        );
        
        const data = await response.json();
        
        if (response.ok && data.items) {
          result.validationDetails.videosTest = true;
          result.testsPassed++;
          console.log('✅ Videos test passed');
        } else {
          if (!result.lastError) {
            result.lastError = data.error?.message || 'Videos request failed';
            result.errorCode = response.status;
          }
          console.log(`❌ Videos test failed: ${data.error?.message || 'Unknown error'}`);
        }
      } catch (error) {
        if (!result.lastError) {
          result.lastError = `Network error in videos test: ${error instanceof Error ? error.message : 'Unknown error'}`;
          result.errorCode = 0;
        }
        console.log(`❌ Videos test error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
      
      // Small delay between tests
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Test 5: Playlists Endpoint Test (same as diagnostic tool)
      console.log('🧪 Test 5: Playlists endpoint test...');
      try {
        const response = await fetch(
          `https://www.googleapis.com/youtube/v3/playlists?part=snippet&channelId=UCBJycsmduvYEL83R_U4JriQ&maxResults=1&key=${apiKey}`,
          { 
            method: 'GET',
            headers: { 'Accept': 'application/json' }
          }
        );
        
        const data = await response.json();
        
        if (response.ok && data.items) {
          result.validationDetails.playlistsTest = true;
          result.testsPassed++;
          console.log('✅ Playlists test passed');
        } else {
          if (!result.lastError) {
            result.lastError = data.error?.message || 'Playlists request failed';
            result.errorCode = response.status;
          }
          console.log(`❌ Playlists test failed: ${data.error?.message || 'Unknown error'}`);
        }
      } catch (error) {
        if (!result.lastError) {
          result.lastError = `Network error in playlists test: ${error instanceof Error ? error.message : 'Unknown error'}`;
          result.errorCode = 0;
        }
        console.log(`❌ Playlists test error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
      
      // Small delay between tests
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Test 6: Channel Statistics Test (same as diagnostic tool)
      console.log('🧪 Test 6: Channel statistics test...');
      try {
        const response = await fetch(
          `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=UCBJycsmduvYEL83R_U4JriQ&key=${apiKey}`,
          { 
            method: 'GET',
            headers: { 'Accept': 'application/json' }
          }
        );
        
        const data = await response.json();
        
        if (response.ok && data.items && data.items.length > 0) {
          result.validationDetails.statsTest = true;
          result.testsPassed++;
          console.log('✅ Channel statistics test passed');
        } else {
          if (!result.lastError) {
            result.lastError = data.error?.message || 'Channel statistics request failed';
            result.errorCode = response.status;
          }
          console.log(`❌ Channel statistics test failed: ${data.error?.message || 'Unknown error'}`);
        }
      } catch (error) {
        if (!result.lastError) {
          result.lastError = `Network error in channel statistics test: ${error instanceof Error ? error.message : 'Unknown error'}`;
          result.errorCode = 0;
        }
        console.log(`❌ Channel statistics test error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
      
      // Determine if key is working based on diagnostic tool logic
      // A key is considered working if:
      // 1. Format is valid AND
      // 2. Either at least 2 out of 5 API tests pass OR all failures are quota-related
      const apiTestsPassed = result.testsPassed - (result.validationDetails.formatValid ? 1 : 0);
      
      // Check if failures are quota-related (quota errors mean the key is valid!)
      const isQuotaLimited = result.lastError && (
        result.lastError.includes('quota') || 
        result.lastError.includes('exceeded') ||
        result.errorCode === 403
      );
      
      result.isWorking = result.validationDetails.formatValid && (
        apiTestsPassed >= 2 || // Normal success condition
        (apiTestsPassed >= 1 && isQuotaLimited) // Quota-limited but valid key
      );
      
      console.log(`🎯 Diagnostic validation complete: ${result.testsPassed}/${result.totalTests} tests passed, isWorking: ${result.isWorking}`);
      
      return result;
      
    } catch (error) {
      console.error('❌ DiagnosticAlignment validation error:', error);
      result.lastError = `Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`;
      result.errorCode = 500;
      return result;
    }
  }
  
  /**
   * Compare rotation system results with diagnostic system results
   */
  static async compareRotationWithDiagnostic(): Promise<ComparisonResult> {
    console.log('🔍 DiagnosticAlignment: Starting comparison between rotation and diagnostic systems...');
    
    try {
      // Import UnifiedYouTubeKeyDetector dynamically to avoid circular imports
      const { UnifiedYouTubeKeyDetector } = await import('./UnifiedYouTubeKeyDetector');
      
      // Get results from rotation system
      console.log('📊 Getting rotation system results...');
      const rotationResult = await UnifiedYouTubeKeyDetector.getAllWorkingKeys();
      
      console.log('🔬 Running diagnostic validation on all keys...');
      const diagnosticResults: DiagnosticResult[] = [];
      
      // Test each key using diagnostic logic
      for (const key of rotationResult.totalKeys) {
        console.log(`🧪 Testing key ${key.id} with diagnostic logic...`);
        
        try {
          const diagnosticResult = await this.validateKeyUsingDiagnosticLogic(key.api_key);
          diagnosticResult.keyId = key.id; // Use actual key ID
          diagnosticResults.push(diagnosticResult);
          
          // Small delay between key tests to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000));
          
        } catch (error) {
          console.error(`❌ Failed to test key ${key.id}:`, error);
          diagnosticResults.push({
            keyId: key.id,
            isWorking: false,
            quotaUsed: 0,
            quotaLimit: 10000,
            lastError: `Test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            testsPassed: 0,
            totalTests: 6,
            validationDetails: {
              formatValid: false,
              basicChannelTest: false,
              searchTest: false,
              videosTest: false,
              playlistsTest: false,
              statsTest: false
            }
          });
        }
      }
      
      // Compare results
      console.log('📋 Comparing results...');
      const discrepancies: ComparisonResult['discrepancies'] = [];
      let consistentKeys = 0;
      
      for (const rotationKey of rotationResult.totalKeys) {
        const diagnosticResult = diagnosticResults.find(d => d.keyId === rotationKey.id);
        
        if (!diagnosticResult) {
          discrepancies.push({
            keyId: rotationKey.id,
            rotationStatus: rotationKey.status,
            diagnosticStatus: 'not_tested',
            reason: 'Key not tested by diagnostic system'
          });
          continue;
        }
        
        // Compare statuses
        const rotationIsActive = rotationKey.status === 'active';
        const diagnosticIsWorking = diagnosticResult.isWorking;
        
        if (rotationIsActive === diagnosticIsWorking) {
          consistentKeys++;
        } else {
          discrepancies.push({
            keyId: rotationKey.id,
            rotationStatus: rotationKey.status,
            diagnosticStatus: diagnosticIsWorking ? 'working' : 'not_working',
            reason: diagnosticIsWorking 
              ? `Rotation system marked as ${rotationKey.status} but diagnostic tests pass (${diagnosticResult.testsPassed}/${diagnosticResult.totalTests})`
              : `Rotation system marked as ${rotationKey.status} but diagnostic tests fail: ${diagnosticResult.lastError}`
          });
        }
      }
      
      const rotationActiveKeys = rotationResult.activeKeys.length;
      const diagnosticWorkingKeys = diagnosticResults.filter(d => d.isWorking).length;
      const overallConsistency = rotationResult.totalKeys.length > 0 
        ? (consistentKeys / rotationResult.totalKeys.length) * 100 
        : 100;
      
      const comparisonResult: ComparisonResult = {
        rotationSystemKeys: rotationActiveKeys,
        diagnosticSystemKeys: diagnosticWorkingKeys,
        consistentKeys,
        inconsistentKeys: discrepancies.length,
        discrepancies,
        overallConsistency
      };
      
      console.log('🎯 Comparison complete:', {
        rotationActiveKeys,
        diagnosticWorkingKeys,
        consistentKeys,
        inconsistentKeys: discrepancies.length,
        overallConsistency: `${overallConsistency.toFixed(1)}%`
      });
      
      // Log discrepancies for debugging
      if (discrepancies.length > 0) {
        console.warn('⚠️ Found discrepancies between systems:');
        discrepancies.forEach(d => {
          console.warn(`  - Key ${d.keyId}: rotation=${d.rotationStatus}, diagnostic=${d.diagnosticStatus} (${d.reason})`);
        });
      } else {
        console.log('✅ Perfect consistency between rotation and diagnostic systems!');
      }
      
      return comparisonResult;
      
    } catch (error) {
      console.error('❌ DiagnosticAlignment comparison error:', error);
      throw error;
    }
  }
  
  /**
   * Get a summary of diagnostic alignment status
   */
  static async getAlignmentSummary(): Promise<{
    isAligned: boolean;
    consistencyPercentage: number;
    lastComparisonTime: string;
    recommendations: string[];
  }> {
    try {
      const comparison = await this.compareRotationWithDiagnostic();
      
      const isAligned = comparison.overallConsistency >= 90; // 90% threshold for alignment
      const recommendations: string[] = [];
      
      if (!isAligned) {
        recommendations.push('Systems are not well aligned - investigate discrepancies');
        
        if (comparison.rotationSystemKeys > comparison.diagnosticSystemKeys) {
          recommendations.push('Rotation system detects more active keys than diagnostic - check for false positives');
        } else if (comparison.rotationSystemKeys < comparison.diagnosticSystemKeys) {
          recommendations.push('Diagnostic system finds more working keys than rotation - check rotation detection logic');
        }
        
        if (comparison.discrepancies.length > 0) {
          recommendations.push(`${comparison.discrepancies.length} keys have status discrepancies - review individual key statuses`);
        }
      } else {
        recommendations.push('Systems are well aligned - no action needed');
      }
      
      return {
        isAligned,
        consistencyPercentage: comparison.overallConsistency,
        lastComparisonTime: new Date().toISOString(),
        recommendations
      };
      
    } catch (error) {
      console.error('❌ Error getting alignment summary:', error);
      return {
        isAligned: false,
        consistencyPercentage: 0,
        lastComparisonTime: new Date().toISOString(),
        recommendations: [`Error getting alignment status: ${error instanceof Error ? error.message : 'Unknown error'}`]
      };
    }
  }
}