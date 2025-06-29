
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface SmartQueueItem {
  id: string;
  video_title: string;
  channel: string;
  status: string;
  priority: number;
  business_priority_score: number;
  queue_position: number;
  customer_plan: string;
  customer_lifetime_value: number;
  urgency_level: string;
  estimated_processing_time: number;
  created_at: string;
  scheduled_for: string;
  client_id: string;
  customer_name?: string;
  customer_email?: string;
  estimated_wait_time?: number;
}

export interface QueueMetrics {
  totalPending: number;
  totalProcessing: number;
  avgWaitTime: number;
  processingSpeed: number;
  queueHealth: number;
}

export const useSmartQueue = () => {
  const queryClient = useQueryClient();

  // Fetch smart queue data with priority calculations
  const { data: queueData, isLoading: queueLoading, refetch: refetchQueue } = useQuery({
    queryKey: ['smartQueue'],
    queryFn: async () => {
      const { data: queueItems, error } = await supabase
        .from('content_queue')
        .select('*')
        .order('business_priority_score', { ascending: false })
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Enhance with customer data
      const enhancedItems: SmartQueueItem[] = [];
      
      for (const item of queueItems || []) {
        let customerName = 'Unknown';
        let customerEmail = 'Unknown';
        
        if (item.client_id) {
          const { data: customerData } = await supabase
            .from('customers')
            .select('full_name, email')
            .eq('id', item.client_id)
            .single();
          
          if (customerData) {
            customerName = customerData.full_name || 'Unknown';
            customerEmail = customerData.email || 'Unknown';
          }
        }

        enhancedItems.push({
          ...item,
          customer_name: customerName,
          customer_email: customerEmail,
          estimated_wait_time: item.queue_position * 10 // Rough estimate
        });
      }

      return enhancedItems;
    },
    refetchInterval: 30000
  });

  // Fetch queue metrics
  const { data: metrics } = useQuery({
    queryKey: ['queueMetrics'],
    queryFn: async () => {
      const { data: metricsData, error } = await supabase
        .from('queue_metrics')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      // Calculate current metrics if no data exists
      const totalPending = queueData?.filter(item => item.status === 'pending').length || 0;
      const totalProcessing = queueData?.filter(item => item.status === 'processing').length || 0;

      return {
        totalPending,
        totalProcessing,
        avgWaitTime: metricsData?.avg_wait_time_minutes || 0,
        processingSpeed: metricsData?.processing_speed_per_hour || 6,
        queueHealth: metricsData?.queue_health_score || 100
      } as QueueMetrics;
    },
    refetchInterval: 60000
  });

  // Update priority mutation
  const updatePriorityMutation = useMutation({
    mutationFn: async ({ itemId, urgencyLevel }: { itemId: string; urgencyLevel: string }) => {
      const { error } = await supabase
        .from('content_queue')
        .update({ urgency_level: urgencyLevel })
        .eq('id', itemId);

      if (error) throw error;

      // Trigger queue position recalculation
      const { error: functionError } = await supabase.rpc('update_queue_positions');
      if (functionError) throw functionError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['smartQueue'] });
      toast({
        title: "Priority Updated",
        description: "Queue priority has been updated successfully"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update priority",
        variant: "destructive"
      });
    }
  });

  // Manual priority override mutation
  const overridePriorityMutation = useMutation({
    mutationFn: async ({ itemId, newScore }: { itemId: string; newScore: number }) => {
      const { error } = await supabase
        .from('content_queue')
        .update({ business_priority_score: newScore })
        .eq('id', itemId);

      if (error) throw error;

      // Trigger queue position recalculation
      const { error: functionError } = await supabase.rpc('update_queue_positions');
      if (functionError) throw functionError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['smartQueue'] });
      toast({
        title: "Priority Override Applied",
        description: "Manual priority override has been applied"
      });
    }
  });

  // Bulk operations mutation
  const bulkOperationMutation = useMutation({
    mutationFn: async ({ itemIds, operation, value }: { 
      itemIds: string[]; 
      operation: 'pause' | 'resume' | 'prioritize' | 'urgency';
      value?: string | number;
    }) => {
      let updateData: any = {};

      switch (operation) {
        case 'pause':
          updateData = { status: 'paused' };
          break;
        case 'resume':
          updateData = { status: 'pending' };
          break;
        case 'prioritize':
          updateData = { urgency_level: 'urgent' };
          break;
        case 'urgency':
          updateData = { urgency_level: value };
          break;
      }

      const { error } = await supabase
        .from('content_queue')
        .update(updateData)
        .in('id', itemIds);

      if (error) throw error;

      // Trigger queue position recalculation
      const { error: functionError } = await supabase.rpc('update_queue_positions');
      if (functionError) throw functionError;
    },
    onSuccess: (_, { operation }) => {
      queryClient.invalidateQueries({ queryKey: ['smartQueue'] });
      toast({
        title: "Bulk Operation Complete",
        description: `${operation} operation completed successfully`
      });
    }
  });

  return {
    queueData,
    metrics,
    queueLoading,
    refetchQueue,
    updatePriority: updatePriorityMutation.mutate,
    overridePriority: overridePriorityMutation.mutate,
    bulkOperation: bulkOperationMutation.mutate,
    isUpdating: updatePriorityMutation.isPending || overridePriorityMutation.isPending || bulkOperationMutation.isPending
  };
};
