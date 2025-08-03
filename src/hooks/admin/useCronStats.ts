import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useCronStats = () => {
  return useQuery({
    queryKey: ['cronStats'],
    queryFn: async () => {
      // Get queue items count
      const { data: queueData, error: queueError } = await supabase
        .from('content_queue')
        .select('id')
        .eq('status', 'pending');

      if (queueError) throw queueError;

      // Get completed jobs today from API validations
      const { data: completedData, error: completedError } = await supabase
        .from('api_key_validations')
        .select('id')
        .eq('validation_status', 'valid')
        .gte('created_at', new Date().toISOString().split('T')[0]);

      if (completedError) throw completedError;

      // Get failed validations today
      const { data: failedData, error: failedError } = await supabase
        .from('api_key_validations')
        .select('id')
        .eq('validation_status', 'needs_attention')
        .gte('created_at', new Date().toISOString().split('T')[0]);

      if (failedError) throw failedError;

      // Get processing events for active jobs
      const { data: processingData, error: processingError } = await supabase
        .from('processing_events')
        .select('id')
        .eq('event_type', 'processing_started')
        .gte('created_at', new Date(Date.now() - 3600000).toISOString()); // Last hour

      if (processingError) throw processingError;

      return {
        activeJobs: processingData?.length || 0,
        completedToday: completedData?.length || 0,
        queueItems: queueData?.length || 0,
        failedJobs: failedData?.length || 0
      };
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
};