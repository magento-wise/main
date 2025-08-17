import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useCronActivities = () => {
  return useQuery({
    queryKey: ['cronActivities'],
    queryFn: async () => {
      // Get actual cron job run history using our new function
      const { data: cronRuns, error: cronError } = await supabase
        .rpc('cron_job_last_runs');

      if (cronError) {
        console.warn('Could not fetch cron runs:', cronError);
      }

      // Transform cron runs into activities format
      const activities = [];

      if (cronRuns && cronRuns.length > 0) {
        cronRuns.forEach((run: any) => {
          activities.push({
            id: run.runid,
            jobName: `Cron Job #${run.jobid}`,
            status: run.status === 'Never Run' ? 'pending' : 
                    run.status === 'Completed' ? 'completed' : 
                    run.status === 'Recent' ? 'completed' : 'failed',
            startTime: run.start_time ? new Date(run.start_time).toLocaleString() : 'Never',
            endTime: run.end_time ? new Date(run.end_time).toLocaleString() : 'Never',
            duration: run.duration ? run.duration : '-',
            result: run.return_message || run.status,
            dataSource: run.data_source
          });
        });
      }

      // If no cron runs, get fallback data from API validations
      if (activities.length === 0) {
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

        if (!validationError && validationData) {
          validationData.forEach(validation => {
            activities.push({
              id: validation.id,
              jobName: `API Key Validation (${validation.api_provider})`,
              status: validation.validation_status === 'valid' ? 'completed' : 
                      validation.validation_status === 'pending' ? 'running' : 'failed',
              startTime: new Date(validation.created_at).toLocaleString(),
              endTime: validation.last_validated_at ? new Date(validation.last_validated_at).toLocaleString() : '-',
              duration: validation.response_time_ms ? `${validation.response_time_ms}ms` : '-',
              result: validation.validation_status === 'valid' ? 'API key validated successfully' :
                      validation.error_message || `Status: ${validation.validation_status}`,
              dataSource: 'api_key_validations'
            });
          });
        }
      }

      // Sort by most recent first
      return activities.sort((a, b) => {
        if (a.startTime === 'Never' && b.startTime === 'Never') return 0;
        if (a.startTime === 'Never') return 1;
        if (b.startTime === 'Never') return -1;
        return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
      });
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });
};