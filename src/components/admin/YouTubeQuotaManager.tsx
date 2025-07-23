import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { RefreshCw, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { useState } from 'react';

const YouTubeQuotaManager = () => {
  const [isResetting, setIsResetting] = useState(false);
  const [lastReset, setLastReset] = useState<string | null>(null);

  const [realQuotaData, setRealQuotaData] = React.useState<any>(null);
  const [isCheckingRealQuota, setIsCheckingRealQuota] = React.useState(false);

  const handleResetQuotas = async () => {
    setIsResetting(true);
    
    try {
      console.log('🔄 Starting YouTube quota reset...');
      
      const { data, error } = await supabase.functions.invoke('reset-youtube-quotas', {
        body: {}
      });

      if (error) {
        console.error('Reset error:', error);
        toast.error(`Failed to reset YouTube quotas: ${error.message}`);
        return;
      }

      console.log('✅ Reset completed:', data);
      setLastReset(new Date().toLocaleString());
      
      if (data.summary) {
        toast.success(
          `YouTube monitoring reset completed! 
           ✅ ${data.summary.successful} channels processed successfully
           ❌ ${data.summary.failed} channels failed`
        );
      } else {
        toast.success('YouTube quotas reset successfully!');
      }

    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error('Unexpected error occurred during reset');
    } finally {
      setIsResetting(false);
    }
  };

  const handleCheckRealQuota = async () => {
    setIsCheckingRealQuota(true);
    
    try {
      console.log('🔍 Checking real YouTube quota usage...');
      
      const { data, error } = await supabase.functions.invoke('google-cloud-quota-monitor', {
        body: {}
      });

      if (error) {
        console.error('Real quota check error:', error);
        toast.error(`Failed to check real quota: ${error.message}`);
        return;
      }

      console.log('✅ Real quota check completed:', data);
      setRealQuotaData(data);
      
      if (data.success) {
        const overThreshold = data.summary?.keysOverThreshold || 0;
        const withWarning = data.summary?.keysWithWarning || 0;
        
        if (overThreshold > 0) {
          toast.error(`🚨 ${overThreshold} keys have >90% real quota usage!`);
        } else if (withWarning > 0) {
          toast.warning(`⚠️ ${withWarning} keys have >80% real quota usage`);
        } else {
          toast.success('✅ All YouTube API keys have healthy quota levels');
        }
      }

    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error('Unexpected error occurred during real quota check');
    } finally {
      setIsCheckingRealQuota(false);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <RefreshCw className="w-5 h-5 mr-2" />
          YouTube Quota Manager
        </CardTitle>
        <CardDescription className="text-gray-300">
          Reset YouTube API quotas and trigger manual monitoring for all channels
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Real Quota Status */}
        {realQuotaData ? (
          <div className={`flex items-center justify-between p-4 rounded-lg ${
            realQuotaData.summary?.keysOverThreshold > 0 
              ? 'bg-red-500/10 border border-red-500/20'
              : realQuotaData.summary?.keysWithWarning > 0
              ? 'bg-yellow-500/10 border border-yellow-500/20'
              : 'bg-green-500/10 border border-green-500/20'
          }`}>
            <div className="flex items-center space-x-3">
              {realQuotaData.summary?.keysOverThreshold > 0 ? (
                <AlertTriangle className="w-5 h-5 text-red-400" />
              ) : realQuotaData.summary?.keysWithWarning > 0 ? (
                <AlertTriangle className="w-5 h-5 text-yellow-400" />
              ) : (
                <CheckCircle className="w-5 h-5 text-green-400" />
              )}
              <div>
                <p className={`font-medium ${
                  realQuotaData.summary?.keysOverThreshold > 0 ? 'text-red-200' :
                  realQuotaData.summary?.keysWithWarning > 0 ? 'text-yellow-200' : 'text-green-200'
                }`}>Real Google Cloud Quota Status</p>
                <p className={`text-sm ${
                  realQuotaData.summary?.keysOverThreshold > 0 ? 'text-red-300' :
                  realQuotaData.summary?.keysWithWarning > 0 ? 'text-yellow-300' : 'text-green-300'
                }`}>
                  Average usage: {realQuotaData.summary?.averageDailyUsage}% | 
                  {realQuotaData.summary?.keysOverThreshold > 0 && ` ${realQuotaData.summary.keysOverThreshold} keys >90%`}
                  {realQuotaData.summary?.keysWithWarning > 0 && ` ${realQuotaData.summary.keysWithWarning} keys >80%`}
                  {!realQuotaData.summary?.keysOverThreshold && !realQuotaData.summary?.keysWithWarning && ' All keys healthy'}
                </p>
              </div>
            </div>
            <Badge className={
              realQuotaData.summary?.keysOverThreshold > 0 ? 'bg-red-500/20 text-red-400' :
              realQuotaData.summary?.keysWithWarning > 0 ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400'
            }>
              {realQuotaData.summary?.keysOverThreshold > 0 ? 'Critical' :
               realQuotaData.summary?.keysWithWarning > 0 ? 'Warning' : 'Healthy'}
            </Badge>
          </div>
        ) : (
          <div className="flex items-center justify-between p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="w-5 h-5 text-blue-400" />
              <div>
                <p className="text-blue-200 font-medium">Quota Status</p>
                <p className="text-blue-300 text-sm">Click "Check Real Quota" to get accurate Google Cloud usage data</p>
              </div>
            </div>
            <Badge className="bg-blue-500/20 text-blue-400">
              Check Needed
            </Badge>
          </div>
        )}

        {lastReset && (
          <div className="flex items-center justify-between p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
            <div className="flex items-center space-x-3">
              <CheckCircle className="w-5 h-5 text-green-400" />
              <div>
                <p className="text-green-200 font-medium">Last Reset</p>
                <p className="text-green-300 text-sm">{lastReset}</p>
              </div>
            </div>
            <Badge className="bg-green-500/20 text-green-400">
              Completed
            </Badge>
          </div>
        )}

        {/* Real Quota Details */}
        {realQuotaData?.quotaResults && (
          <div className="space-y-3">
            <h4 className="text-white font-medium">Real Quota Usage Per Key:</h4>
            <div className="space-y-2">
              {realQuotaData.quotaResults.map((result: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-2 bg-white/5 rounded">
                  <span className="text-gray-300 text-sm">Key {result.keyId}</span>
                  <div className="flex items-center space-x-2">
                    <span className="text-gray-300 text-sm">
                      {result.dailyQueries}/{result.dailyLimit} ({result.dailyUsagePercentage}%)
                    </span>
                    <Badge className={`text-xs ${
                      parseFloat(result.dailyUsagePercentage) > 90 ? 'bg-red-500/20 text-red-400' :
                      parseFloat(result.dailyUsagePercentage) > 80 ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400'
                    }`}>
                      {parseFloat(result.dailyUsagePercentage) > 90 ? 'Critical' :
                       parseFloat(result.dailyUsagePercentage) > 80 ? 'Warning' : 'OK'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <h4 className="text-white font-medium">Available Actions:</h4>
          <ul className="text-gray-300 text-sm space-y-1 ml-4">
            <li>• <strong>Check Real Quota:</strong> Get accurate usage from Google Cloud Monitoring API</li>
            <li>• <strong>Reset Quotas:</strong> Rotate API keys and trigger fresh monitoring</li>
            <li>• Uses service account authentication for precise quota tracking</li>
            <li>• Prevents false alerts by using real Google Cloud data</li>
          </ul>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button
            onClick={handleCheckRealQuota}
            disabled={isCheckingRealQuota}
            className="w-full bg-green-600 hover:bg-green-700 text-white"
          >
            {isCheckingRealQuota ? (
              <>
                <Clock className="w-4 h-4 mr-2 animate-spin" />
                Checking Real Quota...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Check Real Quota
              </>
            )}
          </Button>

          <Button
            onClick={handleResetQuotas}
            disabled={isResetting}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isResetting ? (
              <>
                <Clock className="w-4 h-4 mr-2 animate-spin" />
                Resetting YouTube Quotas...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Reset YouTube Quotas & Trigger Monitoring
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default YouTubeQuotaManager;