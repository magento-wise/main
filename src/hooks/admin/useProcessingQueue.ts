
import { useState, useEffect } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface ProcessingQueueItem {
  id: string;
  video_title: string;
  status: string;
  priority: number;
  scheduled_for: string;
  client_id: string;
  customer_id: string; // Added missing property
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
      
      // First, get the content queue items with a fresh query
      const { data: queueData, error: queueError } = await supabase
        .from('content_queue')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (queueError) {
        console.error('❌ Error fetching queue data:', queueError);
        throw queueError;
      }

      console.log(`📋 Found ${queueData?.length || 0} queue items`);

      // Then get customer data separately and combine
      const queueWithCustomers: ProcessingQueueItem[] = [];
      
      if (queueData && queueData.length > 0) {
        for (const item of queueData) {
          let customerName = 'Unknown';
          let customerEmail = 'Unknown';
          
          if (item.client_id) {
            // Try customers table first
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
          
          queueWithCustomers.push({
            ...item,
            customer_id: item.client_id || '', // Map client_id to customer_id
            customer_name: customerName,
            customer_email: customerEmail
          });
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
    // Initial load
    fetchProcessingQueue();
    
    // Set up interval to refresh every 30 seconds
    const interval = setInterval(fetchProcessingQueue, 30000);
    
    return () => clearInterval(interval);
  }, []);

  return {
    processingQueue,
    fetchProcessingQueue,
    isLoading
  };
};
