
import React, { useState, useEffect } from 'react';
import { Integration } from '../IntegrationTypes';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export const useAIIntegrationsManager = () => {
  const { user } = useAuth();
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load integrations from database
  useEffect(() => {
    if (user) {
      loadIntegrations();
    }
  }, [user]);

  const loadIntegrations = async () => {
    if (!user) return;
    
    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('brand_settings')
        .eq('user_id', user.id)
        .single();

      if (customer?.brand_settings && typeof customer.brand_settings === 'object' && customer.brand_settings !== null) {
        const brandSettings = customer.brand_settings as Record<string, any>;
        if (brandSettings.ai_integrations && Array.isArray(brandSettings.ai_integrations)) {
          // Convert JSON data back to Integration objects with proper Date types
          const loadedIntegrations = brandSettings.ai_integrations.map((item: any) => ({
            ...item,
            createdAt: new Date(item.createdAt)
          }));
          setIntegrations(loadedIntegrations);
        }
      }
    } catch (error) {
      console.error('Error loading AI integrations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveIntegrationsToDatabase = async (updatedIntegrations: Integration[]) => {
    if (!user) return;

    try {
      const { data: customer } = await supabase
        .from('customers')
        .select('brand_settings')
        .eq('user_id', user.id)
        .single();

      const currentBrandSettings = (customer?.brand_settings && typeof customer.brand_settings === 'object' && customer.brand_settings !== null) 
        ? customer.brand_settings as Record<string, any>
        : {};

      // Convert Integration objects to JSON-compatible format
      const jsonCompatibleIntegrations = updatedIntegrations.map(integration => ({
        ...integration,
        createdAt: integration.createdAt.toISOString()
      }));

      const { error } = await supabase
        .from('customers')
        .update({
          brand_settings: {
            ...currentBrandSettings,
            ai_integrations: jsonCompatibleIntegrations
          },
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (error) throw error;
    } catch (error) {
      console.error('Error saving AI integrations:', error);
      throw error;
    }
  };

  const handleIntegrationAdded = async (integration: Integration) => {
    try {
      const updatedIntegrations = [...integrations, integration];
      await saveIntegrationsToDatabase(updatedIntegrations);
      setIntegrations(updatedIntegrations);
      
      toast({
        title: "Integration Added",
        description: `${integration.name} has been successfully connected and saved.`
      });
    } catch (error) {
      toast({
        title: "Save Failed",
        description: "Failed to save the integration. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteIntegration = async (id: string) => {
    try {
      const updatedIntegrations = integrations.filter(integration => integration.id !== id);
      await saveIntegrationsToDatabase(updatedIntegrations);
      setIntegrations(updatedIntegrations);
      
      toast({
        title: "Integration Removed",
        description: "The integration has been successfully removed."
      });
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: "Failed to remove the integration. Please try again.",
        variant: "destructive"
      });
    }
  };

  return {
    integrations,
    isLoading,
    handleIntegrationAdded,
    handleDeleteIntegration
  };
};
