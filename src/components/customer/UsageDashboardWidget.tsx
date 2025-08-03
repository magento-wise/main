import React from 'react';

interface UsageStats {
  articlesGenerated: number;
  apiCallsUsed: number;
  apiCallsLimit: number;
  storageUsed: number;
  storageLimit: number;
  remainingDays: number;
}

const UsageDashboardWidget: React.FC = () => {
  // Mock data - in real implementation, this would come from props or API
  const usageStats: UsageStats = {
    articlesGenerated: 47,
    apiCallsUsed: 1247,
    apiCallsLimit: 2000,
    storageUsed: 2.3,
    storageLimit: 5.0,
    remainingDays: 23
  };

  const getApiUsagePercentage = () => {
    return Math.round((usageStats.apiCallsUsed / usageStats.apiCallsLimit) * 100);
  };

  const getStorageUsagePercentage = () => {
    return Math.round((usageStats.storageUsed / usageStats.storageLimit) * 100);
  };

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-400';
    if (percentage >= 75) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 75) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="w-[500px] h-[350px] bg-white rounded-xl shadow-lg border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Usage Dashboard</h2>
          <p className="text-sm text-gray-500">Subscription overview</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-500">Days remaining</div>
          <div className="text-lg font-bold text-blue-600">{usageStats.remainingDays}</div>
        </div>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Articles Generated */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-blue-600 font-medium">Articles Generated</p>
              <p className="text-2xl font-bold text-blue-900">{usageStats.articlesGenerated}</p>
            </div>
            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>
        </div>

        {/* API Calls */}
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-purple-600 font-medium">API Calls</p>
              <p className="text-2xl font-bold text-purple-900">{usageStats.apiCallsUsed}</p>
              <p className="text-xs text-purple-600">/ {usageStats.apiCallsLimit}</p>
            </div>
            <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bars */}
      <div className="space-y-4">
        {/* API Usage Progress */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">API Usage</span>
            <span className={`text-sm font-medium ${getUsageColor(getApiUsagePercentage())}`}>
              {getApiUsagePercentage()}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(getApiUsagePercentage())}`}
              style={{ width: `${Math.min(getApiUsagePercentage(), 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Storage Usage Progress */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">Storage</span>
            <span className={`text-sm font-medium ${getUsageColor(getStorageUsagePercentage())}`}>
              {getStorageUsagePercentage()}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(getStorageUsagePercentage())}`}
              style={{ width: `${Math.min(getStorageUsagePercentage(), 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Last updated: {new Date().toLocaleDateString()}</span>
          <span className="text-blue-600 font-medium">View Details →</span>
        </div>
      </div>
    </div>
  );
};

export default UsageDashboardWidget; 