
import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';

import ChannelManager from '@/components/ChannelManager';

const Channels = () => {
  const { user, loading } = useAuth();
  const { data: customer, isLoading } = useCustomerData(user, loading);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleUpdate = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-center">
          <p className="text-white text-lg">Setting up your account...</p>
          <p className="text-gray-300 mt-2">Please complete your profile setup first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
      <div className="max-w-[1440px] mx-auto w-full">
        <div className="mb-8 lg:mb-10">
          <h1 className="text-2xl lg:text-3xl font-bold text-white mb-3">Channel Manager</h1>
          <p className="text-base lg:text-lg text-gray-300">Manage your YouTube channels and publishing settings</p>
        </div>
        
        <ChannelManager customerId={customer.id} onStatsUpdate={handleUpdate} />
      </div>
    </div>
  );
};

export default Channels;
