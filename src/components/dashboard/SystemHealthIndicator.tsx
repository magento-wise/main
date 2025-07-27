import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CircleCheck, CircleAlert, CircleX, Youtube, Trash2, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { RejectedBin } from './RejectedBin';
export const SystemHealthIndicator: React.FC = () => {
  const {
    user
  } = useAuth();
  const [systemConfig, setSystemConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [showRejectedBin, setShowRejectedBin] = useState(false);
  const [isRefreshingCount, setIsRefreshingCount] = useState(false);
  const fetchRejectedCount = async () => {
    if (!user) return;
    setIsRefreshingCount(true);
    try {
      // Get customer ID
      const {
        data: customer
      } = await supabase.from('customers').select('id').eq('user_id', user.id).single();
      if (!customer) return;

      // Count rejected articles and previews
      const [articlesResponse, previewsResponse] = await Promise.all([
        supabase.from('articles').select('id', {
          count: 'exact',
          head: true
        }).eq('customer_id', customer.id).eq('status', 'rejected'),
        supabase.from('article_previews').select('id', {
          count: 'exact',
          head: true
        }).eq('user_id', user.id).eq('status', 'rejected')
      ]);

      const articlesCount = articlesResponse.count || 0;
      const previewsCount = previewsResponse.count || 0;
      const totalCount = articlesCount + previewsCount;

      console.log('🔍 Rejected Count Debug:', {
        articlesCount,
        previewsCount,
        totalCount,
        customerId: customer.id,
        userId: user.id
      });

      setRejectedCount(totalCount);
    } catch (error) {
      console.error('Error fetching rejected count:', error);
      setRejectedCount(0); // Reset to 0 on error
    } finally {
      setIsRefreshingCount(false);
    }
  };
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Update system health check first
        await supabase.functions.invoke('system-health-update');

        // Fetch system config
        const configResponse = await supabase.from('system_config').select('enable_auto_monitoring, last_global_check').order('id', {
          ascending: false
        }).limit(1).single();
        if (configResponse.error) throw configResponse.error;
        setSystemConfig(configResponse.data);

        // Fetch rejected count
        await fetchRejectedCount();
      } catch (error) {
        console.error('Error fetching system health data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Set up interval to update every 5 minutes
    const interval = setInterval(fetchData, 5 * 60 * 1000);
    
    // Listen for rejected count updates from other components
    const handleRejectedCountUpdate = (event: CustomEvent) => {
      console.log('🔄 SystemHealthIndicator: Received rejected count update:', event.detail);
      setRejectedCount(event.detail.count);
    };
    
    window.addEventListener('rejectedCountUpdated', handleRejectedCountUpdate as EventListener);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('rejectedCountUpdated', handleRejectedCountUpdate as EventListener);
    };
  }, [user]);
  const getHealthStatus = () => {
    if (!systemConfig || !systemConfig.last_global_check) return 'unknown';
    const isAutoMonitoringEnabled = systemConfig.enable_auto_monitoring;
    const lastCheck = new Date(systemConfig.last_global_check);
    const now = new Date();
    const hoursSinceLastCheck = (now.getTime() - lastCheck.getTime()) / (1000 * 60 * 60);
    if (!isAutoMonitoringEnabled) return 'disabled';
    if (hoursSinceLastCheck > 48) return 'error';
    if (hoursSinceLastCheck > 24) return 'warning';
    return 'healthy';
  };
  const status = getHealthStatus();
  const getStatusConfig = () => {
    switch (status) {
      case 'healthy':
        return {
          icon: CircleCheck,
          color: 'bg-green-500/20 text-green-300 border-green-500/30',
          text: 'Monitoring Active'
        };
      case 'warning':
        return {
          icon: CircleAlert,
          color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
          text: 'Check Delayed'
        };
      case 'error':
        return {
          icon: CircleX,
          color: 'bg-red-500/20 text-red-300 border-red-500/30',
          text: 'System Issue'
        };
      case 'disabled':
        return {
          icon: CircleX,
          color: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
          text: 'Monitoring Off'
        };
      default:
        return {
          icon: CircleAlert,
          color: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
          text: 'Unknown'
        };
    }
  };
  if (loading) {
    return <div className="flex items-center gap-3">
        <Badge variant="outline" className="bg-gray-500/20 text-gray-300 border-gray-500/30 backdrop-blur-sm">
          Loading...
        </Badge>
      </div>;
  }
  const statusConfig = getStatusConfig();
  const Icon = statusConfig.icon;
  return <>
      <div className="flex items-center gap-3">
        
        
        

        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setShowRejectedBin(true)} 
          className={`${rejectedCount > 0 ? 'bg-red-500/20 text-red-300 border-red-500/30 hover:bg-red-500/30' : 'bg-gray-500/20 text-gray-300 border-gray-500/30 hover:bg-gray-500/30'} backdrop-blur-sm flex items-center gap-2`}
        >
          <Trash2 className="w-3 h-3" />
          ({rejectedCount})
        </Button>
        
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={fetchRejectedCount}
          disabled={isRefreshingCount}
          className="text-gray-300 hover:text-white"
          title="Refresh rejected count"
        >
          <RefreshCw className={`w-3 h-3 ${isRefreshingCount ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      <RejectedBin isOpen={showRejectedBin} onClose={() => setShowRejectedBin(false)} onRefresh={fetchRejectedCount} />
    </>;
};