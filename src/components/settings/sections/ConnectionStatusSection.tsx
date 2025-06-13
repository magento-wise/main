
import React from 'react';
import ConnectionStatusPanel from '../ConnectionStatusPanel';
import { Customer } from '@/types/customer';

interface ConnectionStatusSectionProps {
  customer: Customer | null;
}

const ConnectionStatusSection: React.FC<ConnectionStatusSectionProps> = ({ customer }) => {
  const isWebsiteConnected = Boolean(customer?.wordpress_url);

  return (
    <ConnectionStatusPanel 
      isConnected={isWebsiteConnected}
      wordpressUrl={customer?.wordpress_url}
    />
  );
};

export default ConnectionStatusSection;
