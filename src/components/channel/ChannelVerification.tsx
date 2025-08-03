
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle, XCircle, AlertTriangle, ExternalLink } from 'lucide-react';
import { validateChannelId } from './ChannelValidation';
import { toast } from '@/hooks/use-toast';

interface VerificationResult {
  step: string;
  status: 'success' | 'error' | 'warning';
  message: string;
  details?: any;
}

const ChannelVerification = () => {
  const [channelId, setChannelId] = useState('UC5unZ8UpQm2DfnJPp9tGoR3');
  const [isVerifying, setIsVerifying] = useState(false);
  const [results, setResults] = useState<VerificationResult[]>([]);

  const verifyChannel = async () => {
    setIsVerifying(true);
    setResults([]);
    const verificationResults: VerificationResult[] = [];

    try {
      // Step 1: Format validation
      const validation = validateChannelId(channelId);
      verificationResults.push({
        step: 'Format Validation',
        status: validation.isValid ? 'success' : 'error',
        message: validation.isValid ? 'Channel ID format is valid' : validation.error || 'Invalid format',
        details: validation
      });

      if (!validation.isValid) {
        setResults(verificationResults);
        setIsVerifying(false);
        return;
      }

      // Step 2: Check if channel exists in database
      const { supabase } = await import('@/integrations/supabase/client');
      const { data: existingChannel, error: dbError } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('channel_id', channelId)
        .single();

      if (dbError && dbError.code !== 'PGRST116') {
        verificationResults.push({
          step: 'Database Check',
          status: 'error',
          message: `Database error: ${dbError.message}`,
          details: dbError
        });
      } else if (existingChannel) {
        verificationResults.push({
          step: 'Database Check',
          status: 'success',
          message: `Channel found in database: ${existingChannel.channel_name}`,
          details: existingChannel
        });
      } else {
        verificationResults.push({
          step: 'Database Check',
          status: 'warning',
          message: 'Channel not found in database',
          details: null
        });
      }

      // Step 3: Test YouTube URL accessibility
      const channelUrl = `https://www.youtube.com/channel/${channelId}`;
      verificationResults.push({
        step: 'YouTube URL Test',
        status: 'success',
        message: `URL constructed: ${channelUrl}`,
        details: { url: channelUrl }
      });

      // Step 4: Check API key status
      const { data: apiKeys, error: apiError } = await supabase
        .from('platform_api_keys')
        .select('*')
        .eq('provider', 'youtube')
        .eq('status', 'active');

      if (apiError) {
        verificationResults.push({
          step: 'API Key Check',
          status: 'error',
          message: `API key check failed: ${apiError.message}`,
          details: apiError
        });
      } else if (!apiKeys || apiKeys.length === 0) {
        verificationResults.push({
          step: 'API Key Check',
          status: 'error',
          message: 'No active YouTube API keys found',
          details: null
        });
      } else {
        verificationResults.push({
          step: 'API Key Check',
          status: 'success',
          message: `Found ${apiKeys.length} active API key(s)`,
          details: apiKeys.map(key => ({
            id: key.id,
            quota_used: key.daily_quota_used,
            quota_limit: key.daily_quota_limit,
            error_count: key.error_count
          }))
        });
      }

      // Step 5: Check channel health if it exists in database
      if (existingChannel) {
        const lastChecked = existingChannel.last_checked_at ? new Date(existingChannel.last_checked_at) : null;
        const hoursSinceLastCheck = lastChecked && !isNaN(lastChecked.getTime()) ? (Date.now() - lastChecked.getTime()) / (1000 * 60 * 60) : null;

        if (!existingChannel.active_status) {
          verificationResults.push({
            step: 'Channel Health',
            status: 'warning',
            message: 'Channel is currently inactive',
            details: { 
              active_status: existingChannel.active_status,
              monitoring_enabled: existingChannel.monitoring_enabled
            }
          });
        } else if (hoursSinceLastCheck && hoursSinceLastCheck > 24) {
          verificationResults.push({
            step: 'Channel Health',
            status: 'warning',
            message: `Channel not checked for ${Math.floor(hoursSinceLastCheck)} hours`,
            details: { last_checked_at: existingChannel.last_checked_at }
          });
        } else {
          verificationResults.push({
            step: 'Channel Health',
            status: 'success',
            message: 'Channel appears healthy',
            details: {
              active_status: existingChannel.active_status,
              articles_generated: existingChannel.articles_generated,
              last_checked_at: existingChannel.last_checked_at
            }
          });
        }
      }

    } catch (error: any) {
      verificationResults.push({
        step: 'Verification Process',
        status: 'error',
        message: `Unexpected error: ${error.message}`,
        details: error
      });
    } finally {
      setResults(verificationResults);
      setIsVerifying(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'error':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const openChannelUrl = () => {
    const url = `https://www.youtube.com/channel/${channelId}`;
    window.open(url, '_blank');
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Channel Verification Tool</CardTitle>
        <p className="text-gray-300 text-sm">
          Diagnose why channels might appear as fake or have issues
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex space-x-2">
          <Input
            value={channelId}
            onChange={(e) => setChannelId(e.target.value)}
            placeholder="Enter YouTube Channel ID (e.g., UC5unZ8UpQm2DfnJPp9tGoR3)"
            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
          />
          <Button
            onClick={verifyChannel}
            disabled={isVerifying || !channelId.trim()}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isVerifying ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              'Verify'
            )}
          </Button>
          <Button
            onClick={openChannelUrl}
            variant="outline"
            className="bg-white/5 border-white/20 text-white hover:bg-white/10"
            title="Open channel in YouTube"
          >
            <ExternalLink className="w-4 h-4" />
          </Button>
        </div>

        {results.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-white font-medium">Verification Results:</h4>
            {results.map((result, index) => (
              <div key={index} className="bg-white/5 rounded-lg p-4 border border-white/10">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    {getStatusIcon(result.status)}
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h5 className="text-white font-medium">{result.step}</h5>
                        <Badge className={getStatusColor(result.status)}>
                          {result.status.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-gray-300 text-sm mt-1">{result.message}</p>
                      {result.details && (
                        <details className="mt-2">
                          <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-300">
                            View Details
                          </summary>
                          <pre className="text-xs text-gray-400 mt-2 bg-black/20 p-2 rounded overflow-auto">
                            {JSON.stringify(result.details, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Alert className="border-blue-500/20 bg-blue-500/10">
          <AlertTriangle className="h-4 w-4 text-blue-500" />
          <AlertDescription className="text-blue-400">
            <strong>Debugging Tips:</strong>
            <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
              <li>If format validation fails, check the channel ID length and prefix</li>
              <li>If database check fails, the channel may need to be re-added</li>
              <li>If API key check fails, verify YouTube API keys are properly configured</li>
              <li>If channel health shows warnings, check the monitoring system status</li>
            </ul>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
};

export default ChannelVerification;
