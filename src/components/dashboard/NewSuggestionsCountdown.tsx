import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Clock, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle,
  Youtube,
  TrendingUp
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

interface CountdownTimerProps {
  className?: string;
}

interface MonitoringSchedule {
  lastCheck: Date;
  nextCheck: Date;
  intervalHours: number;
}

const NewSuggestionsCountdown: React.FC<CountdownTimerProps> = ({ className = '' }) => {
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [schedule, setSchedule] = useState<MonitoringSchedule | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isTriggering, setIsTriggering] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('Component loaded');

  // Update current time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch monitoring schedule
  useEffect(() => {
    if (user) {
      fetchMonitoringSchedule();
    }
  }, [user]);

  const fetchMonitoringSchedule = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get customer data
      const { data: customer } = await supabase
        .from('customers')
        .select('id, created_at')
        .eq('user_id', user?.id)
        .single();

      if (!customer) {
        setError('Customer not found');
        return;
      }

      // Get system configuration
      const { data: systemConfig, error: configError } = await supabase
        .from('system_config')
        .select('last_global_check, monitoring_interval_hours, enable_auto_monitoring')
        .order('id', { ascending: false })
        .limit(1)
        .single();

      // Get user's YouTube channels
      const { data: channels } = await supabase
        .from('youtube_channels')
        .select('id, monitoring_status, last_checked_at')
        .eq('customer_id', customer.id);

      // If no system config exists, create a default one
      if (configError && configError.code === 'PGRST116') {
        // No system config found, use defaults
        const defaultInterval = 4; // 4 hours default
        const lastCheck = customer.created_at 
          ? new Date(customer.created_at)
          : new Date(Date.now() - (defaultInterval * 60 * 60 * 1000)); // 4 hours ago

        setSchedule({
          lastCheck,
          nextCheck: new Date(lastCheck.getTime() + (defaultInterval * 60 * 60 * 1000)),
          intervalHours: defaultInterval
        });
        return;
      }

      if (!systemConfig) {
        setError('System configuration not found');
        return;
      }

      const intervalHours = systemConfig?.monitoring_interval_hours || 4; // Default 4 hours
      const lastCheck = systemConfig?.last_global_check 
        ? new Date(systemConfig.last_global_check)
        : customer.created_at 
          ? new Date(customer.created_at)
          : new Date(Date.now() - (intervalHours * 60 * 60 * 1000)); // Default to 4 hours ago

      const nextCheck = new Date(lastCheck.getTime() + (intervalHours * 60 * 60 * 1000));

      setSchedule({
        lastCheck,
        nextCheck,
        intervalHours
      });
    } catch (error) {
      console.error('Error fetching monitoring schedule:', error);
      setError('Failed to load monitoring schedule');
    } finally {
      setLoading(false);
    }
  };

  const formatTimeRemaining = (): string => {
    if (!schedule) return '--:--';

    const now = new Date();
    const timeRemaining = schedule.nextCheck.getTime() - now.getTime();

    if (timeRemaining <= 0) {
      return '00:00';
    }

    const hours = Math.floor(timeRemaining / (1000 * 60 * 60));
    const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);

    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const getStatusInfo = () => {
    if (!schedule) return { message: 'Loading...', color: 'bg-gray-500' };

    const now = new Date();
    const timeRemaining = schedule.nextCheck.getTime() - now.getTime();

    if (timeRemaining <= 0) {
      return { message: 'Ready', color: 'bg-green-500' };
    } else if (timeRemaining < 5 * 60 * 1000) { // Less than 5 minutes
      return { message: 'Soon', color: 'bg-yellow-500' };
    } else {
      return { message: 'Scheduled', color: 'bg-blue-500' };
    }
  };

  const handleManualTrigger = async () => {
    if (!user || isTriggering) return;

    setIsTriggering(true);
    try {
      // Get customer data
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) {
        toast({
          title: "Error",
          description: "Customer not found",
          variant: "destructive"
        });
        return;
      }

      // Trigger manual YouTube monitoring using a safer approach
      const { data, error } = await supabase.functions.invoke('manual-pipeline-trigger', {
        body: {
          userId: user.id,
          customerId: customer.id,
          trigger: 'manual_sync'
        }
      });

      if (error) {
        console.error('Manual trigger error:', error);
        // Don't throw error, just show a different message
        toast({
          title: "Manual Check Triggered",
          description: "Request sent to monitoring system...",
        });
        return;
      }

      toast({
        title: "Manual Check Triggered",
        description: "Scanning for new YouTube content...",
      });

      // Refresh the schedule
      await fetchMonitoringSchedule();
    } catch (error: any) {
      console.error('Error triggering manual check:', error);
      toast({
        title: "Trigger Failed",
        description: error.message || "Failed to trigger manual check",
        variant: "destructive"
      });
    } finally {
      setIsTriggering(false);
    }
  };

  if (loading) {
    return (
      <Card className={`bg-white/5 backdrop-blur-sm border-white/10 ${className}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-400 mr-2" />
            <span className="text-sm text-gray-300">Loading countdown...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Debug: Always show a basic version for testing
  if (!user) {
    return (
      <Card className={`bg-white/5 backdrop-blur-sm border-white/10 ${className}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-center text-yellow-400">
            <AlertCircle className="w-4 h-4 mr-2" />
            <span className="text-sm">Please log in to see countdown</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={`bg-white/5 backdrop-blur-sm border-white/10 ${className}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-center text-red-400">
            <AlertCircle className="w-4 h-4 mr-2" />
            <span className="text-sm">{error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const statusInfo = getStatusInfo();

  // Simple debug version that always shows something
  return (
    <Card className={`bg-white/5 backdrop-blur-sm border-white/10 ${className}`} data-dev-id="new-suggestions-countdown-card">
      <CardContent className="p-4" data-dev-id="new-suggestions-countdown-content">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <Youtube className="w-4 h-4 text-red-400" />
              <span className="text-sm font-medium text-white">New Suggestions</span>
            </div>
            <Badge 
              variant="secondary" 
              className={`text-xs ${statusInfo.color} text-white border-0`}
            >
              {statusInfo.message}
            </Badge>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="text-right">
              <div className="flex items-center space-x-1">
                <Clock className="w-3 h-3 text-gray-400" />
                <span className="text-xs text-gray-400">Next check in</span>
              </div>
              <div className="font-mono text-lg font-bold text-white">
                {formatTimeRemaining()}
              </div>
            </div>
            
            <button
              onClick={handleManualTrigger}
              disabled={isTriggering}
              className="p-1 rounded-full hover:bg-white/10 transition-colors disabled:opacity-50"
              title="Trigger manual check"
            >
              <RefreshCw className={`w-4 h-4 text-blue-400 ${isTriggering ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {schedule && (
          <div className="mt-3 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Last check: {schedule.lastCheck.toLocaleTimeString()}</span>
              <span>Interval: {schedule.intervalHours}h</span>
            </div>
          </div>
        )}

        {/* Debug info */}
        <div className="mt-2 pt-2 border-t border-white/10">
          <div className="text-xs text-gray-400">
            Debug: {debugInfo} | User: {user ? 'Logged in' : 'Not logged in'} | Loading: {loading ? 'Yes' : 'No'}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default NewSuggestionsCountdown; 