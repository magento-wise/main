import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, RefreshCw, Zap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface ScanCountdownProps {
  userId: string;
}

interface ScanData {
  scanFrequencyMinutes: number;
  lastScanTime: string | null;
  nextScanTime: Date;
  timeRemaining: number;
  isScanning: boolean;
}

// Function to calculate next cron run time
const calculateNextCronRun = (cronSchedule: string, fromDate: Date = new Date()): Date => {
  try {
    // Parse cron schedule (format: "minute hour day month dayOfWeek")
    const parts = cronSchedule.split(' ');
    if (parts.length !== 5) {
      throw new Error('Invalid cron schedule format');
    }

    const [minute, hour, day, month, dayOfWeek] = parts;
    
    // For now, handle the common case: "0 */6 * * *" (every 6 hours)
    if (minute === '0' && hour.startsWith('*/') && day === '*' && month === '*' && dayOfWeek === '*') {
      const interval = parseInt(hour.substring(2));
      const now = new Date(fromDate);
      
      // Round down to the nearest interval
      const currentHour = now.getHours();
      const nextHour = Math.ceil(currentHour / interval) * interval;
      
      const nextRun = new Date(now);
      nextRun.setHours(nextHour, 0, 0, 0);
      
      // If the calculated time is in the past, add one more interval
      if (nextRun <= now) {
        nextRun.setHours(nextRun.getHours() + interval);
      }
      
      return nextRun;
    }
    
    // For other cron schedules, return a reasonable estimate
    // Default to 6 hours from now
    return new Date(fromDate.getTime() + 6 * 60 * 60 * 1000);
    
  } catch (error) {
    console.warn('Error parsing cron schedule:', error);
    // Fallback: return 6 hours from now
    return new Date(fromDate.getTime() + 6 * 60 * 60 * 1000);
  }
};

const ScanCountdown: React.FC<ScanCountdownProps> = ({ userId }) => {
  const [scanData, setScanData] = useState<ScanData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadScanData = async () => {
    try {
      console.log('🔍 ScanCountdown: Loading scan data for userId:', userId);
      setLoading(true);
      
      // Get customer data and plan
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('plan_id')
        .eq('user_id', userId)
        .single();

      if (customerError) throw customerError;

      // Get billing plan scan frequency
      let scanFrequencyMinutes = 360; // Default: 6 hours (matching cron job)
      if (customer.plan_id) {
        const { data: billingPlan, error: planError } = await supabase
          .from('billing_plans')
          .select('scan_frequency_minutes')
          .eq('id', customer.plan_id)
          .single();
        
        if (!planError && billingPlan) {
          scanFrequencyMinutes = billingPlan.scan_frequency_minutes;
        }
      }

      // Get the actual next cron job time from the cron.job table
      const { data: cronJobs, error: cronError } = await supabase
        .from('cron.job')
        .select('schedule, last_run')
        .ilike('command', '%youtube-monitor%')
        .eq('active', true)
        .order('last_run', { ascending: false })
        .limit(1);

      if (cronError) {
        console.warn('Could not fetch cron job data:', cronError);
      }

      const now = new Date();
      let nextScanTime: Date;
      let lastScanTime: string | null = null;

      if (cronJobs && cronJobs.length > 0) {
        const cronJob = cronJobs[0];
        lastScanTime = cronJob.last_run;
        
        // Parse cron schedule to get next run time
        // Default cron schedule is "0 */6 * * *" (every 6 hours)
        const cronSchedule = cronJob.schedule || '0 */6 * * *';
        nextScanTime = calculateNextCronRun(cronSchedule, now);
      } else {
        // Fallback: Get last scan time from channels
        const { data: channels, error: channelsError } = await supabase
          .from('youtube_channels')
          .select('last_checked_at')
          .eq('user_id', userId)
          .eq('active_status', true)
          .order('last_checked_at', { ascending: false })
          .limit(1);

        if (channelsError) throw channelsError;

        lastScanTime = channels?.[0]?.last_checked_at;
        
        // Calculate next scan time based on last scan
        if (lastScanTime) {
          const lastScan = new Date(lastScanTime);
          nextScanTime = new Date(lastScan.getTime() + (scanFrequencyMinutes * 60 * 1000));
          
          // If next scan time is in the past, set it to now + frequency
          if (nextScanTime <= now) {
            nextScanTime = new Date(now.getTime() + (scanFrequencyMinutes * 60 * 1000));
          }
        } else {
          // No previous scan, set next scan to now + frequency
          nextScanTime = new Date(now.getTime() + (scanFrequencyMinutes * 60 * 1000));
        }
      }

      const timeRemaining = Math.max(0, nextScanTime.getTime() - now.getTime());

      console.log('🔍 ScanCountdown: Setting scan data:', {
        scanFrequencyMinutes,
        lastScanTime,
        nextScanTime: nextScanTime.toISOString(),
        timeRemaining,
        isScanning: false
      });
      
      setScanData({
        scanFrequencyMinutes,
        lastScanTime,
        nextScanTime,
        timeRemaining,
        isScanning: false
      });

    } catch (error) {
      console.error('Error loading scan data:', error);
      // Set a default scan data to prevent null return
      setScanData({
        scanFrequencyMinutes: 360, // 6 hours to match cron job
        lastScanTime: null,
        nextScanTime: new Date(Date.now() + 360 * 60 * 1000),
        timeRemaining: 360 * 60 * 1000,
        isScanning: false
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      loadScanData();
    }
  }, [userId]);

  useEffect(() => {
    if (!scanData) return;

    const interval = setInterval(() => {
      setScanData(prev => {
        if (!prev) return prev;
        
        const now = new Date();
        const timeRemaining = Math.max(0, prev.nextScanTime.getTime() - now.getTime());
        
        return {
          ...prev,
          timeRemaining
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [scanData]);

  const formatTime = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);

    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    } else {
      return `${seconds}s`;
    }
  };

  const getFrequencyText = (minutes: number) => {
    if (minutes < 60) return `${minutes} minutes`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} hours`;
    return `${Math.floor(minutes / 1440)} days`;
  };

  if (loading) {
    return (
      <Card className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border-blue-500/30">
        <CardContent className="p-4">
          <div className="flex items-center justify-center">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-400 mr-2" />
            <span className="text-sm text-gray-300">Loading scan info...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!scanData) {
    return (
      <Card className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border-blue-500/30">
        <CardContent className="p-4">
          <div className="flex items-center justify-center">
            <Clock className="w-4 h-4 text-blue-400 mr-2" />
            <span className="text-sm text-gray-300">No scan data available</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const isOverdue = scanData.timeRemaining === 0;

  return (
    <Card className="bg-gradient-to-r from-blue-900/20 to-purple-900/20 border-blue-500/30">
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm font-semibold text-white">Next Channel Scan</h3>
          </div>
          <Badge variant="outline" className="text-xs bg-blue-500/20 border-blue-500/30 text-blue-300">
            {getFrequencyText(scanData.scanFrequencyMinutes)}
          </Badge>
        </div>

        {/* Countdown Timer */}
        <div className="text-center mb-3">
          {isOverdue ? (
            <div className="flex items-center justify-center gap-2">
              <Zap className="w-5 h-5 text-yellow-400 animate-pulse" />
              <span className="text-lg font-bold text-yellow-400">Ready to Scan!</span>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="text-2xl font-bold text-blue-400">
                {formatTime(scanData.timeRemaining)}
              </div>
              <div className="text-xs text-gray-400">
                until next automatic scan
              </div>
            </div>
          )}
        </div>

        {/* Scan Info */}
        <div className="space-y-2 text-xs text-gray-400">
          <div className="flex justify-between">
            <span>Scan frequency:</span>
            <span className="text-blue-300">{getFrequencyText(scanData.scanFrequencyMinutes)}</span>
          </div>
          {scanData.lastScanTime && (
            <div className="flex justify-between">
              <span>Last scan:</span>
              <span className="text-blue-300">
                {new Date(scanData.lastScanTime).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Next scan:</span>
            <span className="text-blue-300">
              {scanData.nextScanTime.toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
          </div>
        </div>

        {/* Manual Scan Button */}
        <div className="mt-3 pt-3 border-t border-white/10">
          <button 
            onClick={loadScanData}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 rounded text-xs text-blue-300 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            Refresh Scan Info
          </button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ScanCountdown; 