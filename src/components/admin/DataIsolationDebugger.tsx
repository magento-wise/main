import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ArticlePreviewService } from '@/services/ArticlePreviewService';
import { 
  Database, 
  Users, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  RefreshCw,
  Trash2,
  Eye
} from 'lucide-react';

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
  const [userData, setUserData] = useState<any>(null);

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

  // Get user's customer data
  const { data: customerData } = useQuery({
    queryKey: ['customer-data'],
    queryFn: async () => {
      if (!currentUser) return null;
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', currentUser.id)
        .single();
      if (error) throw error;
      return data;
    },
    retry: false,
    enabled: !!currentUser
  });

  // Get user's article previews with detailed info
  const { data: userArticlePreviews, refetch: refetchUserArticlePreviews } = useQuery({
    queryKey: ['user-article-previews-detailed'],
    queryFn: async () => {
      if (!customerData) return [];
      const { data, error } = await supabase
        .from('article_previews')
        .select('*')
        .eq('customer_id', customerData.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    retry: false,
    enabled: !!customerData
  });

  const runIsolationCheck = async () => {
    setIsChecking(true);
    try {
      await Promise.all([
        refetchUserPreviews(),
        refetchPreviewIsolation(),
        refetchChannelIsolation(),
        refetchUserChannels(),
        refetchUserArticlePreviews()
      ]);
    } catch (error) {
      console.error('Error running isolation check:', error);
    } finally {
      setIsChecking(false);
    }
  };

  const clearTestData = async () => {
    if (!customerData) return;
    
    try {
      // Clear article previews for this customer
      const { error: previewsError } = await supabase
        .from('article_previews')
        .delete()
        .eq('customer_id', customerData.id);
      
      if (previewsError) throw previewsError;

      // Clear YouTube channels for this customer
      const { error: channelsError } = await supabase
        .from('youtube_channels')
        .delete()
        .eq('customer_id', customerData.id);
      
      if (channelsError) throw channelsError;

      // Refresh data
      await runIsolationCheck();
      
      alert('Test data cleared successfully!');
    } catch (error) {
      console.error('Error clearing test data:', error);
      alert('Error clearing test data: ' + (error as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white">Data Isolation Debugger</CardTitle>
            <Button onClick={runIsolationCheck} disabled={isChecking}>
              <RefreshCw className={`w-4 h-4 mr-2 ${isChecking ? 'animate-spin' : ''}`} />
              {isChecking ? 'Checking...' : 'Refresh'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* User Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white/5 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-4 h-4 text-blue-400" />
                <span className="text-sm font-medium text-gray-300">Current User</span>
              </div>
              <p className="text-white">{currentUser?.email || 'Loading...'}</p>
              <p className="text-xs text-gray-400">ID: {currentUser?.id || 'N/A'}</p>
            </div>
            
            <div className="p-4 bg-white/5 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Database className="w-4 h-4 text-green-400" />
                <span className="text-sm font-medium text-gray-300">Customer Data</span>
              </div>
              <p className="text-white">{customerData?.company_name || 'No customer data'}</p>
              <p className="text-xs text-gray-400">Customer ID: {customerData?.id || 'N/A'}</p>
            </div>
          </div>

          {/* Isolation Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-white/5 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4 text-purple-400" />
                <span className="text-sm font-medium text-gray-300">Article Previews</span>
                <Badge variant={previewIsolationStatus?.isolation_status === 'ISOLATED' ? 'default' : 'destructive'}>
                  {previewIsolationStatus?.isolation_status || 'Checking...'}
                </Badge>
              </div>
              <p className="text-white">Total: {previewIsolationStatus?.total_previews || 0}</p>
              <p className="text-green-400">Yours: {previewIsolationStatus?.user_previews || 0}</p>
              <p className="text-red-400">Others: {previewIsolationStatus?.other_user_previews || 0}</p>
            </div>
            
            <div className="p-4 bg-white/5 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
                <span className="text-sm font-medium text-gray-300">YouTube Channels</span>
                <Badge variant={channelIsolationStatus?.isolation_status === 'ISOLATED' ? 'default' : 'destructive'}>
                  {channelIsolationStatus?.isolation_status || 'Checking...'}
                </Badge>
              </div>
              <p className="text-white">Total: {channelIsolationStatus?.total_channels || 0}</p>
              <p className="text-green-400">Yours: {channelIsolationStatus?.user_channels || 0}</p>
              <p className="text-red-400">Others: {channelIsolationStatus?.other_user_channels || 0}</p>
            </div>
          </div>

          {/* User Data Summary */}
          <div className="p-4 bg-white/5 rounded-lg">
            <div className="flex items-center gap-2 mb-3">
              <Eye className="w-4 h-4 text-blue-400" />
              <span className="text-sm font-medium text-gray-300">Your Data Summary</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-400">Channels</p>
                <p className="text-lg font-semibold text-white">{userChannels?.length || 0}</p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Article Previews</p>
                <p className="text-lg font-semibold text-white">{userArticlePreviews?.length || 0}</p>
              </div>
              <div>
                <p className="text-sm text-gray-400">Pending Previews</p>
                <p className="text-lg font-semibold text-yellow-400">
                  {userArticlePreviews?.filter(p => p.status === 'pending').length || 0}
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button 
              onClick={clearTestData} 
              variant="destructive" 
              size="sm"
              disabled={!customerData}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Clear Test Data
            </Button>
          </div>

          {/* Alerts */}
          {previewIsolationStatus?.other_user_previews > 0 && (
            <Alert className="border-red-500/20 bg-red-500/10">
              <AlertTriangle className="h-4 w-4 text-red-400" />
              <AlertDescription className="text-red-300">
                Warning: Found {previewIsolationStatus.other_user_previews} article previews from other users. 
                This indicates a data isolation issue.
              </AlertDescription>
            </Alert>
          )}

          {channelIsolationStatus?.other_user_channels > 0 && (
            <Alert className="border-red-500/20 bg-red-500/10">
              <AlertTriangle className="h-4 w-4 text-red-400" />
              <AlertDescription className="text-red-300">
                Warning: Found {channelIsolationStatus.other_user_channels} YouTube channels from other users. 
                This indicates a data isolation issue.
              </AlertDescription>
            </Alert>
          )}

          {previewIsolationStatus?.isolation_status === 'ISOLATED' && 
           channelIsolationStatus?.isolation_status === 'ISOLATED' && (
            <Alert className="border-green-500/20 bg-green-500/10">
              <CheckCircle className="h-4 w-4 text-green-400" />
              <AlertDescription className="text-green-300">
                ✅ Data isolation is working correctly. All data belongs to the current user.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DataIsolationDebugger; 