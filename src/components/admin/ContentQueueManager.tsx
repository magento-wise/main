
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Clock, FileText, AlertCircle, Play, Pause, RefreshCw } from 'lucide-react';

const ContentQueueManager = () => {
  const [selectedStatus, setSelectedStatus] = useState('all');
  const queryClient = useQueryClient();

  // Fetch content queue with customer data
  const { data: contentQueue, isLoading, refetch } = useQuery({
    queryKey: ['contentQueue'],
    queryFn: async () => {
      const { data: queueData, error } = await supabase
        .from('content_queue')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;

      // Get customer data separately to avoid join issues
      if (!queueData || queueData.length === 0) return [];

      const customerIds = [...new Set(queueData.map(item => item.client_id).filter(Boolean))];
      
      if (customerIds.length === 0) return queueData.map(item => ({ ...item, customer_name: 'Unknown', plan_tier: 'Basic' }));

      const { data: customersData } = await supabase
        .from('customers')
        .select('id, full_name, strategy_settings, plan')
        .in('id', customerIds);

      // Merge queue data with customer data
      return queueData.map(item => {
        const customer = customersData?.find(c => c.id === item.client_id);
        const strategySettings = customer?.strategy_settings as any || {};
        
        return {
          ...item,
          customer_name: customer?.full_name || 'Unknown',
          plan_tier: customer?.plan || strategySettings.plan_tier || 'Basic'
        };
      });
    },
    refetchInterval: 15000 // Refresh every 15 seconds for real-time monitoring
  });

  // Setup real-time subscription for content_queue changes
  useEffect(() => {
    const channel = supabase
      .channel('content-queue-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'content_queue'
        },
        () => {
          // Invalidate and refetch when data changes
          queryClient.invalidateQueries({ queryKey: ['contentQueue'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const handleRefresh = async () => {
    await refetch();
  };

  const getStatusBadgeColor = (status: string) => {
    const colors = {
      'pending': 'bg-yellow-500/20 text-yellow-400',
      'processing': 'bg-blue-500/20 text-blue-400',
      'completed': 'bg-green-500/20 text-green-400',
      'failed': 'bg-red-500/20 text-red-400'
    };
    return colors[status] || 'bg-gray-500/20 text-gray-400';
  };

  const filteredQueue = contentQueue?.filter(item => 
    selectedStatus === 'all' || item.status === selectedStatus
  ) || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading content queue...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Content Queue Manager</h2>
          <p className="text-gray-300">Monitor and manage content processing pipeline</p>
        </div>
        <div className="flex space-x-2">
          <Button
            onClick={handleRefresh}
            variant="outline"
            className="admin-button-secondary"
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>
      </div>

      {/* Status Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Pending</CardTitle>
            <Clock className="h-4 w-4 text-yellow-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {contentQueue?.filter(item => item.status === 'pending').length || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Processing</CardTitle>
            <RefreshCw className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {contentQueue?.filter(item => item.status === 'processing').length || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Completed</CardTitle>
            <FileText className="h-4 w-4 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {contentQueue?.filter(item => item.status === 'completed').length || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-300">Failed</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {contentQueue?.filter(item => item.status === 'failed').length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Buttons */}
      <div className="flex space-x-2">
        {['all', 'pending', 'processing', 'completed', 'failed'].map((status) => (
          <Button
            key={status}
            onClick={() => setSelectedStatus(status)}
            variant={selectedStatus === status ? "default" : "outline"}
            className={selectedStatus === status 
              ? "bg-blue-500 hover:bg-blue-600" 
              : "bg-white/10 border-white/20 text-white hover:bg-white/20"
            }
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Button>
        ))}
      </div>

      {/* Content Queue Table */}
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Content Queue</CardTitle>
          <CardDescription className="text-gray-300">
            All content items in the processing pipeline
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Client</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Topic</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Status</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Priority</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Scheduled</th>
                  <th className="text-left py-3 px-4 text-gray-300 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQueue.map((item) => (
                  <tr key={item.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-3 px-4">
                      <div>
                        <div className="text-white font-medium">{item.customer_name}</div>
                        <Badge className="text-xs mt-1">
                          {item.plan_tier}
                        </Badge>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {/* YouTube Thumbnail */}
                        {item.video_id && (
                          <img
                            src={`https://img.youtube.com/vi/${item.video_id}/mqdefault.jpg`}
                            alt="YouTube thumbnail"
                            className="w-16 h-12 rounded object-cover flex-shrink-0"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        )}
                        <div>
                          <div className="text-white">{item.topic || item.video_title}</div>
                          <div className="text-gray-400 text-sm">
                            {item.channel && `${item.channel} • `}
                            {item.video_id}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge className={getStatusBadgeColor(item.status)}>
                        {item.status}
                      </Badge>
                      {item.retry_count > 0 && (
                        <div className="text-yellow-400 text-xs mt-1">
                          Retry {item.retry_count}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="outline" className="border-white/20 text-white">
                        {item.priority}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-gray-400 text-sm">
                      {new Date(item.scheduled_for).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex space-x-2">
                        {item.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-green-500/20 border-green-500/20 text-green-400 hover:bg-green-500/30"
                          >
                            <Play className="w-3 h-3" />
                          </Button>
                        )}
                        {item.status === 'processing' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-red-500/20 border-red-500/20 text-red-400 hover:bg-red-500/30"
                          >
                            <Pause className="w-3 h-3" />
                          </Button>
                        )}
                        {item.status === 'failed' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="bg-blue-500/20 border-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                          >
                            <RefreshCw className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ContentQueueManager;
