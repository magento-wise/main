
import React from 'react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Customer } from '@/types/customer';

interface StrategyHeaderProps {
  customer: Customer;
}

const StrategyHeader: React.FC<StrategyHeaderProps> = ({ customer }) => (
  <header className="flex h-16 shrink-0 items-center gap-2 border-b border-white/10 px-4 bg-black/20 backdrop-blur-sm">
    <SidebarTrigger className="text-white hover:bg-white/10 p-2 rounded-lg transition-colors" />
    <div className="flex-1 flex items-center justify-between">
      <div>
        <h1 className="text-xl font-semibold text-white">Content Strategy Wizard</h1>
        <p className="text-xs text-gray-300">Welcome back, {customer.full_name}</p>
      </div>
      <div className="text-xs text-gray-400">
        Last updated: {new Date().toLocaleDateString()}
      </div>
    </div>
  </header>
);

export default StrategyHeader;
