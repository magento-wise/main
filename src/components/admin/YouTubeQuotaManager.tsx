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
        <div className="flex items-center justify-between p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-yellow-400" />
            <div>
              <p className="text-yellow-200 font-medium">Quota Status</p>
              <p className="text-yellow-300 text-sm">Some YouTube channels may be experiencing quota limits</p>
            </div>
          </div>
          <Badge className="bg-yellow-500/20 text-yellow-400">
            Needs Attention
          </Badge>
        </div>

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

        <div className="space-y-3">
          <h4 className="text-white font-medium">What this does:</h4>
          <ul className="text-gray-300 text-sm space-y-1 ml-4">
            <li>• Rotates through available YouTube API keys</li>
            <li>• Triggers fresh monitoring for all active channels</li>
            <li>• Generates new article previews from recent videos</li>
            <li>• Respects rate limits with proper delays</li>
          </ul>
        </div>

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
      </CardContent>
    </Card>
  );
};

export default YouTubeQuotaManager;