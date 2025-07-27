import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, RefreshCw, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

const YouTubeKeyDetectionIssue = () => {
  const [isFixing, setIsFixing] = useState(false);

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
      // Step 1: Activate all valid YouTube API keys (format check only - no quota consumption)
      const validKeys = keyStats?.allKeys.filter(key => 
        isValidYouTubeKeyFormat(key.api_key)
      ) || [];

      for (const key of validKeys) {
        if (key.status !== 'active') {
          await supabase
            .from('platform_api_keys')
            .update({ status: 'active' })
            .eq('id', key.id);
        }
      }

      // Step 2: Deactivate invalid keys (format check only)
      const invalidKeys = keyStats?.allKeys.filter(key => 
        !isValidYouTubeKeyFormat(key.api_key)
      ) || [];

      for (const key of invalidKeys) {
        if (key.status === 'active') {
          await supabase
            .from('platform_api_keys')
            .update({ status: 'inactive' })
            .eq('id', key.id);
        }
      }

      toast({
        title: "Issue Fixed",
        description: `Activated ${validKeys.length} valid format keys and deactivated ${invalidKeys.length} invalid format keys (format check only - no API quota consumed)`,
      });

      refetch();
    } catch (error: any) {
      console.error('Error fixing key detection issue:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to fix key detection issue",
        variant: "destructive"
      });
    } finally {
      setIsFixing(false);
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
              Found {keyStats?.totalKeys} YouTube keys with {keyStats?.activeKeys} active. System checks format only to avoid consuming API quota.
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
                  Some active keys may not be in AIza format (format check only)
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

          {/* Fix Button */}
          <div className="flex justify-center">
            <Button
              onClick={fixKeyDetectionIssue}
              disabled={isFixing}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isFixing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Fixing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Fix Key Detection Issue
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