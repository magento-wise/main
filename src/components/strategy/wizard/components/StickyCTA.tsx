
import React from 'react';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface StickyCTAProps {
  isVisible: boolean;
  customerId: string;
  onStartCreating: () => void;
}

const StickyCTA: React.FC<StickyCTAProps> = ({ isVisible, customerId, onStartCreating }) => {
  // Check if user has YouTube channels
  const { data: hasChannels } = useQuery({
    queryKey: ['hasChannels', customerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('youtube_channels')
        .select('id')
        .eq('customer_id', customerId)
        .eq('active_status', true)
        .limit(1);

      if (error) throw error;
      return data && data.length > 0;
    },
    enabled: !!customerId && isVisible
  });

  // Only show if wizard is complete AND user has channels
  if (!isVisible || !hasChannels) return null;
  
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-purple-900/90 backdrop-blur-md border-t border-white/10 p-4 z-50">
      <div className="max-w-7xl mx-auto flex justify-center">
        <Button
          onClick={onStartCreating}
          size="lg"
          className="bg-blue-600 hover:bg-blue-700 text-white px-8 focus:ring-2 focus:ring-blue-500"
          aria-label="Start creating content"
        >
          🚀 Start Creating Content
        </Button>
      </div>
    </div>
  );
};

export default StickyCTA;
