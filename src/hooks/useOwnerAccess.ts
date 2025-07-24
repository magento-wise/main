import { useState, useEffect } from 'react';
import { validateOwnerAccess } from '@/utils/securityUtils';
import { supabase } from '@/integrations/supabase/client';

export const useOwnerAccess = () => {
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkOwnerAccess = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setIsOwner(false);
        setLoading(false);
        return;
      }

      try {
        const hasAccess = await validateOwnerAccess();
        setIsOwner(hasAccess);
      } catch (error) {
        console.error('Error checking owner access:', error);
        setIsOwner(false);
      } finally {
        setLoading(false);
      }
    };

    checkOwnerAccess();
  }, []);

  return { isOwner, loading };
};