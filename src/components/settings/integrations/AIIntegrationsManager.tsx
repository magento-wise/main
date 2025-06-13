
import React, { useState } from 'react';
import { Integration } from '../IntegrationTypes';

export const useAIIntegrationsManager = () => {
  const [integrations, setIntegrations] = useState<Integration[]>([]);

  const handleIntegrationAdded = (integration: Integration) => {
    setIntegrations(prev => [...prev, integration]);
  };

  const handleDeleteIntegration = (id: string) => {
    setIntegrations(prev => prev.filter(integration => integration.id !== id));
  };

  return {
    integrations,
    handleIntegrationAdded,
    handleDeleteIntegration
  };
};
