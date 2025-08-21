import { useState, useEffect, useCallback } from 'react';
import { validateOwnerAccess } from '@/utils/securityUtils';
import { supabase } from '@/integrations/supabase/client';

export const useOwnerAccess = () => {
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkOwnerAccess = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      setIsOwner(false);
      setLoading(false);
      return;
    }

    try {
      console.log('🔍 Checking owner access for user:', user.email, user.id);
      
      // Use the Edge Function to test owner access
      const { data: testResult, error: testError } = await supabase.functions.invoke('test-owner-access');
      
      if (testError) {
        console.error('Error testing owner access:', testError);
        // Fallback to direct validation
        const hasAccess = await validateOwnerAccess();
        console.log('🔍 Fallback owner access result:', hasAccess);
        setIsOwner(hasAccess);
      } else {
        console.log('🔍 Edge function owner access result:', testResult);
        setIsOwner(testResult.summary.isOwner);
      }
    } catch (error) {
      console.error('Error checking owner access:', error);
      setIsOwner(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkOwnerAccess();
  }, [checkOwnerAccess]);

  // Add a refresh function
  const refreshOwnerAccess = useCallback(() => {
    setLoading(true);
    checkOwnerAccess();
  }, [checkOwnerAccess]);

  return { isOwner, loading, refreshOwnerAccess };
};