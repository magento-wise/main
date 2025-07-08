import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export const useWelcomePopup = () => {
  const { user } = useAuth();
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    checkWelcomePopupStatus();
  }, [user]);

  const checkWelcomePopupStatus = async () => {
    try {
      const { data: customer, error } = await supabase
        .from('customers')
        .select('welcome_popup_seen')
        .eq('user_id', user?.id)
        .single();

      if (error) {
        console.error('Error checking welcome popup status:', error);
        setIsLoading(false);
        return;
      }

      // Show popup if user hasn't seen it yet
      if (customer && !customer.welcome_popup_seen) {
        setShowWelcomePopup(true);
      }
    } catch (error) {
      console.error('Error in checkWelcomePopupStatus:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const markWelcomePopupAsSeen = async () => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('customers')
        .update({ welcome_popup_seen: true })
        .eq('user_id', user.id);

      if (error) {
        console.error('Error marking welcome popup as seen:', error);
        toast({
          title: "Error",
          description: "Failed to save popup status",
          variant: "destructive"
        });
        return;
      }

      setShowWelcomePopup(false);
    } catch (error) {
      console.error('Error in markWelcomePopupAsSeen:', error);
    }
  };

  const closeWelcomePopup = () => {
    setShowWelcomePopup(false);
  };

  return {
    showWelcomePopup,
    isLoading,
    markWelcomePopupAsSeen,
    closeWelcomePopup
  };
};