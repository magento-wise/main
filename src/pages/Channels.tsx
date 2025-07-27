
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import ChannelManager from '@/components/ChannelManager';
import UnprocessedVideosReviewPage from '@/components/channel/UnprocessedVideosReviewPage';

const Channels = () => {
  const { user, loading } = useAuth();
  const { data: customer, isLoading, error } = useCustomerData(user, loading);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showReviewPage, setShowReviewPage] = useState(false);
  const location = useLocation();

  // Check for review parameter
  useEffect(() => {
    if (location.search.includes('review=videos')) {
      setShowReviewPage(true);
    }
  }, [location.search]);

  const handleUpdate = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  // Check for sync parameter and trigger YouTube monitoring
  useEffect(() => {
    if (customer && location.search.includes('sync=true')) {
      triggerYouTubeSync();
    }
  }, [customer, location.search]);

  const triggerYouTubeSync = async () => {
    setIsSyncing(true);
    
    try {
      toast({
        title: "Syncing Channels",
        description: "Scanning YouTube channels for new content...",
      });

      // Trigger YouTube monitor
      const { data, error } = await supabase.functions.invoke('youtube-monitor', {
        body: { 
          action: 'full_sync',
          customerId: customer.id,
          userId: user?.id
        }
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Sync Complete",
        description: "Successfully synced all YouTube channels.",
      });

      // Refresh the page data
      handleUpdate();
    } catch (error: any) {
      console.error('Error syncing channels:', error);
      toast({
        title: "Sync Failed",
        description: error.message || "Failed to sync channels. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSyncing(false);
    }
  };

  console.log('🔍 Channels Page Debug:', {
    user: user?.id,
    userEmail: user?.email,
    authLoading: loading,
    customer: customer?.id,
    customerLoading: isLoading,
    error: error?.message
  });

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-white">
          <p>Loading channels page...</p>
          <p className="text-sm text-gray-400 mt-2">
            Auth: {loading ? 'Loading...' : 'Ready'} | Customer: {isLoading ? 'Loading...' : 'Ready'}
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-center">
          <p className="text-red-400 text-lg">Error loading customer data</p>
          <p className="text-gray-300 mt-2">{error.message}</p>
          <p className="text-sm text-gray-500 mt-4">User: {user?.email}</p>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-center">
          <p className="text-white text-lg">Setting up your account...</p>
          <p className="text-gray-300 mt-2">Please complete your profile setup first.</p>
          <p className="text-sm text-gray-500 mt-4">User: {user?.email}</p>
        </div>
      </div>
    );
  }

  // Show review page if requested
  if (showReviewPage) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
        <div className="max-w-[1440px] mx-auto w-full">
          <UnprocessedVideosReviewPage
            customerId={customer.id}
            onBack={() => {
              setShowReviewPage(false);
              // Update URL to remove review parameter
              window.history.replaceState({}, '', '/channels');
            }}
            onVideoProcessed={handleUpdate}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 px-4 py-6 lg:px-6 xl:px-8">
      <div className="max-w-[1440px] mx-auto w-full">
        <div className="mb-8 lg:mb-10">
          <div className="flex items-center gap-4 mb-3">
            <h1 className="text-2xl lg:text-3xl font-bold text-white">Channel Manager</h1>
            {isSyncing && (
              <div className="flex items-center gap-2 px-3 py-1 bg-blue-600/20 rounded-full border border-blue-500/30">
                <div className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm text-blue-400">Syncing channels...</span>
              </div>
            )}
          </div>
          <p className="text-base lg:text-lg text-gray-300">Manage your YouTube channels and publishing settings</p>
        </div>
        
        <ChannelManager 
          customerId={customer.id} 
          onStatsUpdate={handleUpdate}
          isExternalSync={isSyncing}
        />
      </div>
    </div>
  );
};

export default Channels;
