
import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Customer } from '@/types/customer';
import SmartContentStrategyWizard from './wizard/SmartContentStrategyWizard';
import ContentStrategyContainer from './ContentStrategyContainer';

interface StrategyContainerProps {
  customer: Customer;
  onUpdate: () => void;
}

const StrategyContainer = ({ customer, onUpdate }: StrategyContainerProps) => {
  const [searchParams] = useSearchParams();
  const forceWizard = searchParams.get('wizard') === 'true';
  
  // Check if user has completed strategy setup
  const hasCompletedStrategy = customer.strategy_settings && 
    Object.keys(customer.strategy_settings).length > 0;

  console.log('StrategyContainer:', { 
    hasCompletedStrategy, 
    forceWizard,
    strategySettings: customer.strategy_settings 
  });

  // If wizard is forced (from onboarding) or user hasn't completed strategy, show the wizard
  if (forceWizard || !hasCompletedStrategy) {
    return <SmartContentStrategyWizard customer={customer} onUpdate={onUpdate} />;
  }

  // Otherwise, show the main content strategy interface
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <ContentStrategyContainer customer={customer} onUpdate={onUpdate} />
    </div>
  );
};

export default StrategyContainer;
