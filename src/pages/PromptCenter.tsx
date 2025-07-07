
import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import DeveloperOnlyFeature from '@/components/social/DeveloperOnlyFeature';
import PromptCenterContent from '@/components/prompt-center/PromptCenterContent';

const PromptCenter = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <DeveloperOnlyFeature>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-white">Prompt Center</h1>
            <p className="text-sm text-gray-300">Manage user-specific article writing prompts</p>
          </div>
          
          <PromptCenterContent />
        </div>
      </div>
    </DeveloperOnlyFeature>
  );
};

export default PromptCenter;
