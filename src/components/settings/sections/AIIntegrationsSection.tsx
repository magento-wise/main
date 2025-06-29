
import React from 'react';
import AIIntegrationsCard from '../AIIntegrationsCard';
import { Integration } from '../IntegrationTypes';

interface AIIntegrationsSectionProps {
  integrations: Integration[];
  onIntegrationAdded: (integration: Integration) => void;
  onDeleteIntegration: (id: string) => void;
}

const AIIntegrationsSection: React.FC<AIIntegrationsSectionProps> = ({
  integrations,
  onIntegrationAdded,
  onDeleteIntegration
}) => {
  return (
    <AIIntegrationsCard
      integrations={integrations}
      onIntegrationAdded={onIntegrationAdded}
      onDeleteIntegration={onDeleteIntegration}
    />
  );
};

export default AIIntegrationsSection;
