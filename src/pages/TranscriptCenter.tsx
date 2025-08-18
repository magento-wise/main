import React from 'react';

const TranscriptCenter: React.FC = () => {
  console.log('TranscriptCenter component rendering...');
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">Transcript Center</h1>
        <p className="text-white mb-4">This is a test page - the component is loading!</p>
        <div className="bg-white/10 p-4 rounded-lg">
          <p className="text-white">✅ Component rendered successfully</p>
          <p className="text-white">✅ No Supabase errors</p>
          <p className="text-white">✅ Basic styling working</p>
        </div>
      </div>
    </div>
  );
};

export default TranscriptCenter;
