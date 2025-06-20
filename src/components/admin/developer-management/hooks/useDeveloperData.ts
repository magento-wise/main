
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface DeveloperAccount {
  id: string;
  user_id: string;
  email: string;
  added_by: string | null;
  created_at: string;
  updated_at: string;
}

export const useDeveloperData = () => {
  return useQuery({
    queryKey: ['developers'],
    queryFn: async () => {
      console.log('Fetching developers list...');
      
      const { data, error } = await supabase
        .from('developer_accounts')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching developers:', error);
        throw error;
      }
      
      console.log('Developers fetched:', data);
      return data as DeveloperAccount[] || [];
    }
  });
};
