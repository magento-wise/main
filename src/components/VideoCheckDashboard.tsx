import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Youtube, Plus, AlertCircle, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useYouTubeMonitoring } from '@/hooks/admin/useYouTubeMonitoring';
import CheckNewVideosButton from './admin/CheckNewVideosButton';

const VideoCheckDashboard = () => {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const { runMonitoring, isRunning, lastResult } = useYouTubeMonitoring();

  useEffect(() => {
    fetchChannels();
  }, []);

  const fetchChannels = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: customer } = await supabase
        .from('customers')
        .select('id, user_id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return;

      const { data: youtubeChannels } = await supabase
        .from('youtube_channels')
        .select('*')
        .eq('user_id', customer.user_id)
        .eq('status', 'pending')
        .order('last_checked_at', { ascending: false });

      setChannels(youtubeChannels || []);
    } catch (error) {
      console.error('Error fetching channels:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickCheck = async () => {
    await runMonitoring();
    // Refresh channels after monitoring
    setTimeout(() => {
      fetchChannels();
    }, 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">YouTube Video Monitor</h1>
          <p className="text-muted-foreground">Check for new videos across your channels</p>
        </div>
        <Button onClick={handleQuickCheck} disabled={isRunning}>
          {isRunning ? (
            <>
              <Clock className="w-4 h-4 mr-2 animate-spin" />
              Checking...
            </>
          ) : (
            <>
              <Youtube className="w-4 h-4 mr-2" />
              Check All Channels
            </>
          )}
        </Button>
      </div>

      {channels.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertCircle className="w-5 h-5 mr-2 text-amber-500" />
              No YouTube Channels Found
            </CardTitle>
            <CardDescription>
              You haven't added any YouTube channels to monitor yet.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <Youtube className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Get Started</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Add YouTube channels to automatically monitor for new videos and generate articles.
              </p>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add YouTube Channel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {channels.map((channel: any) => (
            <Card key={channel.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Youtube className="w-5 h-5 mr-2 text-red-500" />
                    {channel.channel_name || 'Unnamed Channel'}
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    channel.monitoring_status === 'active' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {channel.monitoring_status}
                  </span>
                </CardTitle>
                <CardDescription>
                  Channel ID: {channel.channel_id}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Last Checked:</span>
                    <span>
                      {channel.last_checked_at 
                        ? new Date(channel.last_checked_at).toLocaleString()
                        : 'Never'
                      }
                    </span>
                  </div>
                  {channel.last_monitoring_error && (
                    <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                      Error: {channel.last_monitoring_error}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {lastResult && (
        <Card>
          <CardHeader>
            <CardTitle>Last Monitoring Results</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status:</span>
                <span className={lastResult.success ? 'text-green-600' : 'text-red-600'}>
                  {lastResult.success ? 'Success' : 'Failed'}
                </span>
              </div>
              {lastResult.success && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Articles Created:</span>
                    <span>{lastResult.articlesCreated || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Videos Processed:</span>
                    <span>{lastResult.processed || 0}</span>
                  </div>
                </>
              )}
              {lastResult.error && (
                <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                  Error: {lastResult.error}
                </div>
              )}
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Duration: {lastResult.duration}</span>
                <span>{new Date(lastResult.timestamp).toLocaleString()}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default VideoCheckDashboard;