import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import PublishingQueue from '@/components/publishing/PublishingQueue';

const PublishingQueuePage = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Please log in to access the publishing queue.</div>
      </div>
    );
  }

  return <PublishingQueue />;
};

export default PublishingQueuePage;