
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RotateCcw, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

const QuotaResetButton = () => {
  const [isResetting, setIsResetting] = useState(false);

  const handleResetQuotas = async () => {
    setIsResetting(true);
    
    try {
      console.log('🔄 Resetting YouTube API quotas...');
      
      const { data, error } = await supabase.functions.invoke('reset-youtube-quotas');

      if (error) {
        console.error('Quota reset error:', error);
        throw error;
      }

      console.log('Quota reset response:', data);

      toast({
        title: "Success",
        description: data?.message || "YouTube API quotas have been reset successfully"
      });
      
    } catch (error: any) {
      console.error('Failed to reset quotas:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to reset YouTube API quotas",
        variant: "destructive"
      });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <Button
      onClick={handleResetQuotas}
      disabled={isResetting}
      variant="outline"
      className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
    >
      {isResetting ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Resetting...
        </>
      ) : (
        <>
          <RotateCcw className="w-4 h-4 mr-2" />
          Reset API Quotas
        </>
      )}
    </Button>
  );
};

export default QuotaResetButton;
