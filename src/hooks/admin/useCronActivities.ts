import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useCronActivities = () => {
  return useQuery({
    queryKey: ['cronActivities'],
    queryFn: async () => {
      // Get recent API key validations as cron activities
      const { data: validationData, error: validationError } = await supabase
        .from('api_key_validations')
        .select(`
          id,
          api_provider,
          validation_status,
          created_at,
          last_validated_at,
          response_time_ms,
          error_message,
          metadata
        `)
        .order('created_at', { ascending: false })
        .limit(10);

      if (validationError) throw validationError;

      // Get processing events
      const { data: processingData, error: processingError } = await supabase
        .from('processing_events')
        .select(`
          id,
          event_type,
          event_data,
          created_at
        `)
        .order('created_at', { ascending: false })
        .limit(5);

      if (processingError) throw processingError;

      // Transform data into activities format
      const activities = [];

      // Add validation activities
      validationData?.forEach(validation => {
        activities.push({
          id: validation.id,
          jobName: `API Key Validation (${validation.api_provider})`,
          status: validation.validation_status === 'valid' ? 'completed' : 
                  validation.validation_status === 'pending' ? 'running' : 'failed',
          startTime: new Date(validation.created_at).toLocaleString(),
          endTime: validation.last_validated_at ? new Date(validation.last_validated_at).toLocaleString() : '-',
          duration: validation.response_time_ms ? `${validation.response_time_ms}ms` : '-',
          result: validation.validation_status === 'valid' ? 'API key validated successfully' :
                  validation.error_message || `Status: ${validation.validation_status}`
        });
      });

      // Add processing events
      processingData?.forEach(event => {
        activities.push({
          id: event.id,
          jobName: `System Event (${event.event_type})`,
          status: 'completed',
          startTime: new Date(event.created_at).toLocaleString(),
          endTime: new Date(event.created_at).toLocaleString(),
          duration: '-',
          result: JSON.stringify(event.event_data || {})
        });
      });

      // Sort by most recent first
      return activities.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
};