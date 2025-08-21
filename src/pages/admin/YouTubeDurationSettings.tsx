import React from 'react';
import YouTubeDurationSettings from '@/components/admin/youtube/YouTubeDurationSettings';

const YouTubeDurationSettingsPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
      <div className="w-full">
        <div className="mb-8 lg:mb-10">
          <h1 className="text-2xl lg:text-3xl font-bold text-white">YouTube Duration Settings</h1>
          <p className="text-base lg:text-lg text-gray-300">Configure YouTube video duration filtering</p>
        </div>
        
        <YouTubeDurationSettings />
      </div>
    </div>
  );
};

export default YouTubeDurationSettingsPage; 