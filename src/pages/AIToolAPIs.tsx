import React from 'react';
import { ComprehensiveApiKeyManager } from '@/components/settings/ComprehensiveApiKeyManager';

const AIToolAPIs = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            AI Tool APIs
          </h1>
          <p className="text-gray-300 text-lg">
            Manage your API keys for all AI services and integrations
          </p>
        </div>
        
        <ComprehensiveApiKeyManager />
      </div>
    </div>
  );
};

export default AIToolAPIs;