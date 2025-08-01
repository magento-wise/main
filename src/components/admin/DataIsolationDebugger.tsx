import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Shield, 
  Eye, 
  AlertTriangle, 
  CheckCircle, 
  RefreshCw, 
  Database,
  User,
  Lock,
  Youtube
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { ArticlePreviewService } from '@/services/ArticlePreviewService';

interface IsolationStatus {
  total_previews: number;
  user_previews: number;
  other_user_previews: number;
  isolation_status: 'ISOLATED' | 'NOT_ISOLATED';
}

interface ChannelIsolationStatus {
  total_channels: number;
  user_channels: number;
  other_user_channels: number;
  isolation_status: 'ISOLATED' | 'NOT_ISOLATED';
}

const DataIsolationDebugger = () => {
  const [isChecking, setIsChecking] = useState(false);

  // Get current user's previews
  const { data: userPreviews, refetch: refetchUserPreviews } = useQuery({
    queryKey: ['user-article-previews'],
    queryFn: () => ArticlePreviewService.getPreviewsForUser(),
    retry: false
  });

  // Check article preview isolation status
  const { data: previewIsolationStatus, refetch: refetchPreviewIsolation } = useQuery({
    queryKey: ['preview-isolation-status'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('verify_article_preview_isolation');
      if (error) throw error;
      return data[0] as IsolationStatus;
    },
    retry: false
  });

  // Check YouTube channel isolation status
  const { data: channelIsolationStatus, refetch: refetchChannelIsolation } = useQuery({
    queryKey: ['channel-isolation-status'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('verify_youtube_channel_isolation');
      if (error) throw error;
      return data[0] as ChannelIsolationStatus;
    },
    retry: false
  });

  // Get user's channels
  const { data: userChannels, refetch: refetchUserChannels } = useQuery({
    queryKey: ['user-channels'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_user_channels');
      if (error) throw error;
      return data;
    },
    retry: false
  });

  // Get current user info
  const { data: currentUser } = useQuery({
    queryKey: ['current-user'],
    queryFn: async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return user;
    },
    retry: false
  });

  const runIsolationCheck = async () => {
    setIsChecking(true);
    try {
      await Promise.all([
        refetchUserPreviews(),
        refetchPreviewIsolation(),
        refetchChannelIsolation(),
        refetchUserChannels()
      ]);
    } catch (error) {
      console.error('Isolation check failed:', error);
    } finally {
      setIsChecking(false);
    }
  };

  const hasPreviewIsolationIssue = previewIsolationStatus?.isolation_status === 'NOT_ISOLATED';
  const hasPreviewOtherUserData = previewIsolationStatus?.other_user_previews > 0;
  const hasChannelIsolationIssue = channelIsolationStatus?.isolation_status === 'NOT_ISOLATED';
  const hasChannelOtherUserData = channelIsolationStatus?.other_user_channels > 0;

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="flex items-center text-white">
          <Shield className="w-5 h-5 mr-2" />
          Data Isolation Debugger
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current User Info */}
        <div className="bg-white/5 rounded-lg p-4">
          <h4 className="text-white font-medium mb-2 flex items-center">
            <User className="w-4 h-4 mr-2" />
            Current User
          </h4>
          <div className="text-gray-300 text-sm">
            <p><strong>Email:</strong> {currentUser?.email || 'Loading...'}</p>
            <p><strong>User ID:</strong> {currentUser?.id || 'Loading...'}</p>
          </div>
        </div>

        {/* Article Previews Isolation Status */}
        <div className="bg-white/5 rounded-lg p-4">
          <h4 className="text-white font-medium mb-2 flex items-center">
            <Lock className="w-4 h-4 mr-2" />
            Article Previews Isolation
          </h4>
          {previewIsolationStatus ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Status:</span>
                <Badge 
                  variant={hasPreviewIsolationIssue ? "destructive" : "default"}
                  className={hasPreviewIsolationIssue ? "bg-red-500" : "bg-green-500"}
                >
                  {previewIsolationStatus.isolation_status}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Total Previews:</span>
                <span className="text-white">{previewIsolationStatus.total_previews}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Your Previews:</span>
                <span className="text-white">{previewIsolationStatus.user_previews}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Other User Previews:</span>
                <span className="text-white">{previewIsolationStatus.other_user_previews}</span>
              </div>
            </div>
          ) : (
            <p className="text-gray-400">Loading preview isolation status...</p>
          )}
        </div>

        {/* YouTube Channels Isolation Status */}
        <div className="bg-white/5 rounded-lg p-4">
          <h4 className="text-white font-medium mb-2 flex items-center">
            <Youtube className="w-4 h-4 mr-2" />
            YouTube Channels Isolation
          </h4>
          {channelIsolationStatus ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Status:</span>
                <Badge 
                  variant={hasChannelIsolationIssue ? "destructive" : "default"}
                  className={hasChannelIsolationIssue ? "bg-red-500" : "bg-green-500"}
                >
                  {channelIsolationStatus.isolation_status}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Total Channels:</span>
                <span className="text-white">{channelIsolationStatus.total_channels}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Your Channels:</span>
                <span className="text-white">{channelIsolationStatus.user_channels}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-300">Other User Channels:</span>
                <span className="text-white">{channelIsolationStatus.other_user_channels}</span>
              </div>
            </div>
          ) : (
            <p className="text-gray-400">Loading channel isolation status...</p>
          )}
        </div>

        {/* User Data */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* User Previews */}
          <div className="bg-white/5 rounded-lg p-4">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <Eye className="w-4 h-4 mr-2" />
              Your Article Previews
            </h4>
            {userPreviews ? (
              <div className="space-y-2">
                <p className="text-gray-300 text-sm">
                  Found {userPreviews.length} previews
                </p>
                {userPreviews.slice(0, 3).map((preview) => (
                  <div key={preview.id} className="bg-white/5 rounded p-2">
                    <p className="text-white text-sm font-medium">{preview.suggested_title}</p>
                    <p className="text-gray-400 text-xs">{preview.status}</p>
                  </div>
                ))}
                {userPreviews.length > 3 && (
                  <p className="text-gray-400 text-xs">... and {userPreviews.length - 3} more</p>
                )}
              </div>
            ) : (
              <p className="text-gray-400">Loading your previews...</p>
            )}
          </div>

          {/* User Channels */}
          <div className="bg-white/5 rounded-lg p-4">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <Youtube className="w-4 h-4 mr-2" />
              Your YouTube Channels
            </h4>
            {userChannels ? (
              <div className="space-y-2">
                <p className="text-gray-300 text-sm">
                  Found {userChannels.length} channels
                </p>
                {userChannels.slice(0, 3).map((channel) => (
                  <div key={channel.id} className="bg-white/5 rounded p-2">
                    <p className="text-white text-sm font-medium">{channel.channel_name}</p>
                    <p className="text-gray-400 text-xs">{channel.subscriber_count} subscribers</p>
                  </div>
                ))}
                {userChannels.length > 3 && (
                  <p className="text-gray-400 text-xs">... and {userChannels.length - 3} more</p>
                )}
              </div>
            ) : (
              <p className="text-gray-400">Loading your channels...</p>
            )}
          </div>
        </div>

        {/* Security Alerts */}
        {(hasPreviewIsolationIssue || hasChannelIsolationIssue) && (
          <Alert className="border-red-500 bg-red-500/10">
            <AlertTriangle className="h-4 w-4 text-red-400" />
            <AlertDescription className="text-red-300">
              <strong>SECURITY ISSUE DETECTED!</strong> Users can see data from other users. 
              This indicates an RLS policy problem that needs immediate attention.
            </AlertDescription>
          </Alert>
        )}

        {(hasPreviewOtherUserData || hasChannelOtherUserData) && (
          <Alert className="border-yellow-500 bg-yellow-500/10">
            <AlertTriangle className="h-4 w-4 text-yellow-400" />
            <AlertDescription className="text-yellow-300">
              <strong>DATA LEAK DETECTED!</strong> Found data from other users that should not be visible to the current user.
            </AlertDescription>
          </Alert>
        )}

        {!hasPreviewIsolationIssue && !hasChannelIsolationIssue && !hasPreviewOtherUserData && !hasChannelOtherUserData && 
         previewIsolationStatus && channelIsolationStatus && (
          <Alert className="border-green-500 bg-green-500/10">
            <CheckCircle className="h-4 w-4 text-green-400" />
            <AlertDescription className="text-green-300">
              <strong>SECURITY STATUS: GOOD</strong> Data isolation is working correctly. 
              Users can only see their own data.
            </AlertDescription>
          </Alert>
        )}

        {/* Action Buttons */}
        <div className="flex space-x-2">
          <Button
            onClick={runIsolationCheck}
            disabled={isChecking}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isChecking ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <Database className="w-4 h-4 mr-2" />
                Run Isolation Check
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default DataIsolationDebugger; 