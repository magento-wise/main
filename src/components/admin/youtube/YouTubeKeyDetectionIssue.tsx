import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, RefreshCw, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { validateYouTubeApiKeySafely } from '@/utils/safeYouTubeEndpoints';

const YouTubeKeyDetectionIssue = () => {
  const [isFixing, setIsFixing] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);

  const { data: keyStats, refetch, isLoading } = useQuery({
    queryKey: ['youtubeKeyDetection'],
    queryFn: async () => {
      // Get all YouTube API keys from platform_api_keys
      const { data: allKeys, error: allKeysError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube');

      if (allKeysError) throw allKeysError;

      // Get active YouTube API keys
      const { data: activeKeys, error: activeKeysError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active');

      if (activeKeysError) throw activeKeysError;

      // Get YouTube API keys that start with AIza (YouTube format)
      const { data: aizaKeys, error: aizaKeysError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active')
        .ilike('api_key', 'AIza%');

      if (aizaKeysError) throw aizaKeysError;

      // Get keys from customers table
      const { data: customerKeys, error: customerKeysError } = await supabase
        .from('customers')
        .select('youtube_api_key')
        .not('youtube_api_key', 'is', null);

      return {
        totalKeys: allKeys?.length || 0,
        activeKeys: activeKeys?.length || 0,
        aizaKeys: aizaKeys?.length || 0,
        platformKeys: allKeys?.length || 0,
        customerKeys: customerKeys?.length || 0,
        allKeys: allKeys || [],
        activeKeysList: activeKeys || [],
        aizaKeysList: aizaKeys || []
      };
    }
  });

  const fixKeyDetectionIssue = async () => {
    setIsFixing(true);
    try {
      let validKeysCount = 0;
      let invalidKeysCount = 0;
      let quotaExceededCount = 0;

      // Step 1: Validate each key with Google API and get usage data
      for (const key of keyStats?.allKeys || []) {
        console.log(`🔍 Validating key: ${key.id}...`);
        
        const validation = await validateYouTubeApiKeyWithGoogle(key.api_key);
        
        if (validation.isValid) {
          // Update key status and quota information
          const updateData: any = { status: 'active' };
          
          if (validation.quotaUsed !== undefined) {
            updateData.daily_quota_used = validation.quotaUsed;
          }
          if (validation.quotaLimit !== undefined) {
            updateData.daily_quota_limit = validation.quotaLimit;
          }
          
          await supabase
            .from('platform_api_keys')
            .update(updateData)
            .eq('id', key.id);
          
          validKeysCount++;
          
          if (validation.error === 'Quota exceeded') {
            quotaExceededCount++;
          }
        } else {
          // Deactivate invalid keys
          await supabase
            .from('platform_api_keys')
            .update({ 
              status: 'inactive',
              error_count: (key.error_count || 0) + 1
            })
            .eq('id', key.id);
          
          invalidKeysCount++;
          console.log(`❌ Key ${key.id} invalid: ${validation.error}`);
        }
      }

      toast({
        title: "Validation Complete",
        description: `Validated ${keyStats?.allKeys.length || 0} keys: ${validKeysCount} valid, ${invalidKeysCount} invalid, ${quotaExceededCount} quota exceeded`,
      });

      refetch();
    } catch (error: any) {
      console.error('Error fixing key detection issue:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to validate API keys",
        variant: "destructive"
      });
    } finally {
      setIsFixing(false);
    }
  };

  // Function to test quota exceeded scenarios
  const testQuotaScenarios = async () => {
    setIsSimulating(true);
    try {
      let simulatedQuotaExceeded = 0;
      let simulatedHighUsage = 0;
      let normalKeys = 0;

      // Test each key with quota simulation
      for (const key of keyStats?.allKeys || []) {
        console.log(`🧪 Testing quota scenarios for key: ${key.id}...`);
        
        const simulation = await simulateQuotaExceededTest(key.api_key);
        
        if (simulation.isSimulated) {
          // Update database with simulated quota data
          const updateData: any = { status: 'active' };
          
          if (simulation.quotaUsed !== undefined) {
            updateData.daily_quota_used = simulation.quotaUsed;
          }
          if (simulation.quotaLimit !== undefined) {
            updateData.daily_quota_limit = simulation.quotaLimit;
          }
          
          // Add simulation note
          updateData.notes = `Simulated quota test: ${simulation.error}`;
          
          await supabase
            .from('platform_api_keys')
            .update(updateData)
            .eq('id', key.id);
          
          if (simulation.error === 'Quota exceeded') {
            simulatedQuotaExceeded++;
          } else if (simulation.error === 'High usage') {
            simulatedHighUsage++;
          }
        } else {
          normalKeys++;
        }
      }

      toast({
        title: "Quota Simulation Complete",
        description: `Simulated: ${simulatedQuotaExceeded} quota exceeded, ${simulatedHighUsage} high usage, ${normalKeys} normal keys`,
      });

      refetch();
    } catch (error: any) {
      console.error('Error testing quota scenarios:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to test quota scenarios",
        variant: "destructive"
      });
    } finally {
      setIsSimulating(false);
    }
  };

  const hasIssue = keyStats && (
    keyStats.totalKeys > 0 && 
    keyStats.activeKeys === 0
  );

  // Helper function to validate YouTube API key format without consuming quota
  const isValidYouTubeKeyFormat = (apiKey: string): boolean => {
    return apiKey && 
           apiKey.startsWith('AIza') && 
           apiKey.length >= 35 && 
           apiKey.length <= 40;
  };

  // Function to validate YouTube API key with Google API using safe endpoints
  const validateYouTubeApiKeyWithGoogle = async (apiKey: string): Promise<{
    isValid: boolean;
    quotaUsed?: number;
    quotaLimit?: number;
    error?: string;
  }> => {
    try {
      // Use safe validation endpoint (only 1 quota unit)
      const result = await validateYouTubeApiKeySafely(apiKey);
      
      if (result.isValid) {
        return {
          isValid: true,
          quotaUsed: result.quotaUsed,
          quotaLimit: 10000 // Default YouTube quota
        };
      } else {
        // Check specific error types
        if (result.error?.includes('quota')) {
          // Quota exceeded but key is valid
          return { isValid: true, error: 'Quota exceeded' };
        } else if (result.error?.includes('disabled')) {
          return { isValid: false, error: 'YouTube Data API v3 is not enabled' };
        } else if (result.error?.includes('401')) {
          return { isValid: false, error: 'Invalid API key' };
        } else {
          return { isValid: false, error: result.error || 'Unknown error' };
        }
      }
    } catch (error: any) {
      return { isValid: false, error: `Network error: ${error.message}` };
    }
  };

  // Function to simulate quota exceeded testing
  const simulateQuotaExceededTest = async (apiKey: string): Promise<{
    isValid: boolean;
    quotaUsed?: number;
    quotaLimit?: number;
    error?: string;
    isSimulated?: boolean;
  }> => {
    try {
      // First, check if the key is valid with a real API call
      const realValidation = await validateYouTubeApiKeyWithGoogle(apiKey);
      
      if (!realValidation.isValid) {
        return realValidation; // Return real error if key is invalid
      }

      // If key is valid, simulate quota exceeded scenarios
      const simulationType = Math.floor(Math.random() * 3); // 0, 1, or 2
      
      switch (simulationType) {
        case 0:
          // Simulate quota exceeded (403 with quota error)
          return {
            isValid: true,
            quotaUsed: 10000, // Full quota used
            quotaLimit: 10000,
            error: 'Quota exceeded',
            isSimulated: true
          };
          
        case 1:
          // Simulate high quota usage (80%+ used)
          const highUsage = Math.floor(Math.random() * 2000) + 8000; // 8000-10000
          return {
            isValid: true,
            quotaUsed: highUsage,
            quotaLimit: 10000,
            error: highUsage >= 10000 ? 'Quota exceeded' : 'High usage',
            isSimulated: true
          };
          
        case 2:
          // Return normal validation (no simulation)
          return {
            ...realValidation,
            isSimulated: false
          };
      }
    } catch (error: any) {
      return { isValid: false, error: `Simulation error: ${error.message}` };
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-white" />
          <span className="ml-2 text-white">Checking YouTube key detection...</span>
        </CardContent>
      </Card>
    );
  }

  if (!hasIssue) {
    return (
      <Card className="bg-green-500/10 backdrop-blur-md border-green-500/20">
        <CardContent className="flex items-center justify-center py-6">
          <CheckCircle className="w-6 h-6 text-green-400 mr-2" />
          <span className="text-green-400">YouTube key detection is working properly</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-red-500/10 backdrop-blur-md border-red-500/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-red-400 flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              YouTube Key Detection Issue
            </CardTitle>
            <CardDescription className="text-red-300">
              Found {keyStats?.totalKeys} YouTube keys with {keyStats?.activeKeys} active. Click "Fix Issue" to validate all keys with Google API and get usage data.
            </CardDescription>
          </div>
          <Button
            onClick={() => refetch()}
            size="sm"
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Key Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/5 rounded-lg p-3">
              <div className="text-white text-lg font-bold">{keyStats?.totalKeys}</div>
              <div className="text-gray-300 text-sm">Total Keys</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3">
              <div className="text-white text-lg font-bold">{keyStats?.activeKeys}</div>
              <div className="text-gray-300 text-sm">Active Keys</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3">
              <div className="text-white text-lg font-bold">{keyStats?.aizaKeys}</div>
              <div className="text-gray-300 text-sm">AIza Format Keys</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3">
              <div className="text-white text-lg font-bold">{keyStats?.platformKeys + keyStats?.customerKeys}</div>
              <div className="text-gray-300 text-sm">Other Sources</div>
            </div>
          </div>

          {/* Issue Details */}
          <div className="bg-white/5 rounded-lg p-4">
            <h4 className="text-white font-medium mb-3">Issue Details:</h4>
            <div className="space-y-2">
              {keyStats?.totalKeys > 0 && keyStats?.activeKeys === 0 && (
                <div className="flex items-center text-red-300">
                  <XCircle className="w-4 h-4 mr-2" />
                  No active YouTube API keys found
                </div>
              )}
              {keyStats?.activeKeys > 0 && keyStats?.aizaKeys === 0 && (
                <div className="flex items-center text-yellow-300">
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Some active keys may need validation with Google API
                </div>
              )}

              {keyStats?.customerKeys > 0 && (
                <div className="flex items-center text-yellow-300">
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Found {keyStats.customerKeys} keys in customers table
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-4">
            <Button
              onClick={fixKeyDetectionIssue}
              disabled={isFixing}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isFixing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Validating with Google API...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Validate All Keys with Google API
                </>
              )}
            </Button>
            
            <Button
              onClick={testQuotaScenarios}
              disabled={isSimulating}
              variant="outline"
              className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
            >
              {isSimulating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Testing Quota Scenarios...
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Test Quota Scenarios
                </>
              )}
            </Button>
          </div>

          {/* Summary */}
          <div className="text-center text-sm text-gray-400">
            Found {keyStats?.activeKeys} active YouTube keys out of {keyStats?.totalKeys} total keys ({keyStats?.platformKeys} from platform_api_keys, {keyStats?.customerKeys} from customers)
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default YouTubeKeyDetectionIssue; 