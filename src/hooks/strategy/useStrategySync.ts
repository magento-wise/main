
import { useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Customer } from '@/types/customer';
import { StrategySettings } from './types';

export const useStrategySync = (customer: Customer) => {
  const [isSyncing, setIsSyncing] = useState(false);

  const syncWithActivepieces = async (settings: StrategySettings) => {
    setIsSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke('sync-content-strategy', {
        body: {
          customerId: customer.id,
          strategySettings: settings,
          workflowId: customer.activepieces_workflow_id
        }
      });

      if (error) throw error;

      toast({
        title: "Strategy Synced",
        description: "Your content strategy has been updated in the automation system.",
        duration: 5000
      });
    } catch (error: any) {
      console.error('Error syncing with Activepieces:', error);
      toast({
        title: "Sync Failed",
        description: "Failed to sync strategy with automation system. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSyncing(false);
    }
  };

  return { syncWithActivepieces, isSyncing };
};
