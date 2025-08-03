
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface QueueItem {
  id: string;
  video_title: string | null;
  channel: string | null;
  status: string | null;
  priority: number | null;
  created_at: string;
  scheduled_for: string;
  retry_count: number | null;
  video_id: string | null;
  client_id: string | null;
  transcript: string;
  video_url: string | null;
  topic: string | null;
}

interface QueueTabProps {
  queueData: QueueItem[] | undefined;
  queueLoading: boolean;
  onRefresh?: () => void;
}

export const QueueTab = ({ queueData, queueLoading, onRefresh }: QueueTabProps) => {
  const [isResetting, setIsResetting] = useState(false);

  // Enhanced debugging
  console.log('=== QueueTab Debug Info ===');
  console.log('queueLoading:', queueLoading);
  console.log('queueData type:', typeof queueData);
  console.log('queueData value:', queueData);
  console.log('queueData length:', queueData?.length);
  console.log('queueData is array:', Array.isArray(queueData));
  
  if (queueData && queueData.length > 0) {
    console.log('First item structure:', queueData[0]);
    console.log('First item keys:', Object.keys(queueData[0]));
  }

  const resetQueue = async () => {
    setIsResetting(true);
    try {
      const { error } = await supabase
        .from('content_queue')
        .update({
          status: 'pending',
          error_details: null,
          retry_count: 0,
          processing_started_at: null,
          processed_at: null
        })
        .in('status', ['error', 'processing', 'completed']);

      if (error) {
        throw error;
      }

      toast({
        title: "Queue Reset",
        description: "All queue items have been reset to pending status"
      });

      // Refresh the data if callback is provided
      if (onRefresh) {
        onRefresh();
      }
    } catch (error: any) {
      console.error('Failed to reset queue:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to reset queue",
        variant: "destructive"
      });
    } finally {
      setIsResetting(false);
    }
  };

  const getStatusBadge = (status: string | null) => {
    const statusValue = status || 'unknown';
    const colors = {
      'pending': 'bg-yellow-500/20 text-yellow-400',
      'processing': 'bg-blue-500/20 text-blue-400',
      'completed': 'bg-green-500/20 text-green-400',
      'error': 'bg-red-500/20 text-red-400',
      'draft': 'bg-purple-500/20 text-purple-400',
      'published': 'bg-green-500/20 text-green-400'
    };
    return colors[statusValue] || 'bg-gray-500/20 text-gray-400';
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white">Content Processing Queue</CardTitle>
            <CardDescription className="text-gray-300">
              Videos being processed for article generation ({queueData?.length || 0} items)
            </CardDescription>
          </div>
          <Button
            onClick={resetQueue}
            disabled={isResetting || queueLoading}
            variant="outline"
            size="sm"
            className="bg-orange-600/20 border-orange-500/50 text-orange-400 hover:bg-orange-600/30"
          >
            {isResetting ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            {isResetting ? 'Resetting...' : 'Reset Queue'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 p-3 bg-blue-500/20 rounded text-blue-200 text-sm">
          <strong>Debug Info:</strong><br />
          Loading: {queueLoading ? 'Yes' : 'No'}<br />
          Data exists: {queueData ? 'Yes' : 'No'}<br />
          Items count: {queueData?.length || 0}<br />
          Data type: {typeof queueData}
        </div>

        {queueLoading ? (
          <div className="text-center py-8 text-gray-400">Loading queue...</div>
        ) : queueData && queueData.length > 0 ? (
          <div className="space-y-3">
            {queueData.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <Badge className={getStatusBadge(item.status)}>
                      {item.status || 'unknown'}
                    </Badge>
                    <div>
                      <p className="text-white font-medium">
                        {item.video_title || 'Untitled'}
                      </p>
                      <p className="text-gray-400 text-sm">
                        {item.channel || 'Unknown Channel'} • Priority: {item.priority || 'N/A'}
                        {(item.retry_count && item.retry_count > 0) && ` • Retries: ${item.retry_count}`}
                      </p>
                      <p className="text-gray-400 text-xs">
                        Video ID: {item.video_id || 'N/A'} • Client: {item.client_id?.substring(0, 8) || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="text-right text-sm text-gray-400">
                  <p>Created: {new Date(item.created_at).toLocaleString()}</p>
                  <p>Scheduled: {new Date(item.scheduled_for).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400">
            <p>No items in queue</p>
            <p className="text-xs mt-2 text-red-300">
              {queueData === undefined ? 'Data is undefined' : 
               queueData === null ? 'Data is null' : 
               'Data is empty array'}
            </p>
            <p className="text-xs mt-1">Check browser console for detailed debug info</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
