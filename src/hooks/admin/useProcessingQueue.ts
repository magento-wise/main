
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export interface ProcessingQueueItem {
  id: string;
  video_title: string;
  video_id?: string;
  status: string;
  priority: number;
  business_priority_score: number;
  queue_position: number;
  customer_plan: string;
  customer_lifetime_value: number;
  urgency_level: string;
  estimated_processing_time: number;
  scheduled_for: string;
  client_id: string;
  customer_id: string;
  customer_name?: string;
  customer_email?: string;
}

export const useProcessingQueue = () => {
  const [processingQueue, setProcessingQueue] = useState<ProcessingQueueItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchProcessingQueue = async () => {
    setIsLoading(true);
    try {
      console.log('🔄 Fetching fresh processing queue data...');
      
      const { data: queueData, error: queueError } = await supabase
        .from('content_queue')
        .select('*')
        .order('business_priority_score', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(50);

      if (queueError) {
        console.error('❌ Error fetching queue data:', queueError);
        throw queueError;
      }

      console.log(`📋 Found ${queueData?.length || 0} queue items`);

      const queueWithCustomers: ProcessingQueueItem[] = [];
      
      if (queueData && queueData.length > 0) {
        for (const item of queueData) {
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
          
          const queueItem: ProcessingQueueItem = {
            id: item.id,
            video_title: item.video_title || '',
            video_id: item.video_id || '',
            status: item.status || 'pending',
            priority: item.priority || 3,
            business_priority_score: item.business_priority_score || 50,
            queue_position: item.queue_position || 0,
            customer_plan: item.customer_plan || 'starter',
            customer_lifetime_value: item.customer_lifetime_value || 0,
            urgency_level: item.urgency_level || 'normal',
            estimated_processing_time: item.estimated_processing_time || 10,
            scheduled_for: item.scheduled_for || '',
            client_id: item.client_id || '',
            customer_id: item.client_id || '',
            customer_name: customerName,
            customer_email: customerEmail,
          };
          
          queueWithCustomers.push(queueItem);
        }
      }
      
      console.log(`✅ Processed ${queueWithCustomers.length} items with customer data`);
      setProcessingQueue(queueWithCustomers);
      
    } catch (error) {
      console.error('❌ Error fetching processing queue:', error);
      toast({
        title: "Error",
        description: "Failed to fetch processing queue",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProcessingQueue();
    const interval = setInterval(fetchProcessingQueue, 30000);
    return () => clearInterval(interval);
  }, []);

  return {
    processingQueue,
    fetchProcessingQueue,
    isLoading
  };
};
