
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatWaitTime } from '@/utils/priorityEngine';

export interface CustomerQueueStatus {
  position: number;
  estimatedWaitTime: number;
  totalInQueue: number;
  itemsInFrontOfYou: number;
  yourItems: Array<{
    id: string;
    title: string;
    status: string;
    urgencyLevel: string;
    queuePosition: number;
    estimatedWaitTime: number;
  }>;
}

export const useQueueStatus = (customerId?: string) => {
  return useQuery({
    queryKey: ['customerQueueStatus', customerId],
    queryFn: async (): Promise<CustomerQueueStatus> => {
      if (!customerId) throw new Error('Customer ID required');

      // Get customer's items in queue
      const { data: customerItems, error } = await supabase
        .from('content_queue')
        .select('*')
        .eq('client_id', customerId)
        .in('status', ['pending', 'processing'])
        .order('queue_position', { ascending: true });

      if (error) throw error;

      // Get total queue metrics
      const { data: totalQueue, error: totalError } = await supabase
        .from('content_queue')
        .select('id, queue_position')
        .eq('status', 'pending')
        .order('queue_position', { ascending: true });

      if (totalError) throw totalError;

      const yourItems = customerItems?.map(item => ({
        id: item.id,
        title: item.video_title || 'Untitled',
        status: item.status || 'pending',
        urgencyLevel: item.urgency_level || 'normal',
        queuePosition: item.queue_position || 0,
        estimatedWaitTime: (item.queue_position || 0) * 10 // Rough estimate
      })) || [];

      const nextItem = yourItems.find(item => item.status === 'pending');
      const position = nextItem?.queuePosition || 0;
      const totalInQueue = totalQueue?.length || 0;
      const itemsInFrontOfYou = Math.max(0, position - 1);
      const estimatedWaitTime = itemsInFrontOfYou * 10; // 10 minutes per item

      return {
        position,
        estimatedWaitTime,
        totalInQueue,
        itemsInFrontOfYou,
        yourItems
      };
    },
    enabled: !!customerId,
    refetchInterval: 30000 // Refresh every 30 seconds
  });
};
