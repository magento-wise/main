
import React from 'react';
import { Customer } from '@/types/customer';
import SmartContentStrategyWizard from './wizard/SmartContentStrategyWizard';
import ContentStrategyContainer from './ContentStrategyContainer';

interface StrategyContainerProps {
  customer: Customer;
  onUpdate: () => void;
}

const StrategyContainer = ({ customer, onUpdate }: StrategyContainerProps) => {
  // Check if user has completed strategy setup
  const hasCompletedStrategy = customer.strategy_settings && 
    Object.keys(customer.strategy_settings).length > 0;

  console.log('StrategyContainer:', { 
    hasCompletedStrategy, 
    strategySettings: customer.strategy_settings 
  });

  // If user has completed strategy, show the main content strategy interface
  if (hasCompletedStrategy) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
        <ContentStrategyContainer customer={customer} onUpdate={onUpdate} />
      </div>
    );
  }

  // Otherwise, show the wizard for first-time setup
  return <SmartContentStrategyWizard customer={customer} onUpdate={onUpdate} />;
};

export default StrategyContainer;
