import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useManualScan = () => {
  const [isScanning, setIsScanning] = useState(false);

  const triggerManualScan = async () => {
    setIsScanning(true);
    try {
      console.log('🔄 Triggering manual channel scan...');
      
      // Call the youtube-monitor edge function to trigger a manual scan
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { 
          action: 'manual_scan',
          force: true,
          timestamp: new Date().toISOString()
        }
      });

      if (error) {
        throw error;
      }

      toast.success('Manual channel scan started! New suggestions will appear shortly.');
      console.log('✅ Manual scan triggered:', data);
      
      // The scan will run in the background, status will be updated via the hooks
    } catch (error: any) {
      console.error('❌ Error triggering manual scan:', error);
      toast.error(`Failed to start scan: ${error.message}`);
    } finally {
      setIsScanning(false);
    }
  };

  return {
    triggerManualScan,
    isScanning,
  };
};