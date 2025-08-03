import React from 'react';
import UsageDashboardWidget from '../components/customer/UsageDashboardWidget';

const UsageWidgetDemo = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
      <div className="w-full">
        <div className="mb-8 lg:mb-10">
          <h1 className="text-2xl lg:text-3xl font-bold text-white">Usage Dashboard Widget Demo</h1>
          <p className="text-base lg:text-lg text-gray-300">
            Compact and elegant usage dashboard widget (500px × 350px)
          </p>
        </div>

        <div className="flex justify-center">
          <UsageDashboardWidget />
        </div>

        <div className="mt-8 text-center">
          <p className="text-gray-400 text-sm">
            This widget is designed for sidebar or inline dashboard use with clean SaaS styling.
          </p>
        </div>
      </div>
    </div>
  );
};

export default UsageWidgetDemo; 