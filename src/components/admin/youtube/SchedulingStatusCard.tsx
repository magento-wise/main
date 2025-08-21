
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Timer } from 'lucide-react';

interface SchedulingStatusCardProps {
  systemConfig: any;
  getTimeUntilNext: () => string | null;
}

const SchedulingStatusCard = ({ systemConfig, getTimeUntilNext }: SchedulingStatusCardProps) => {
  return (
    <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center">
          <Timer className="w-4 h-4 mr-2 text-blue-400" />
          <span className="text-blue-400 font-medium">Automatic Scheduling</span>
        </div>
        <Badge className={systemConfig?.enable_auto_monitoring ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}>
          {systemConfig?.enable_auto_monitoring ? 'Enabled' : 'Disabled'}
        </Badge>
      </div>
      {systemConfig?.enable_auto_monitoring && (
        <div className="text-sm text-gray-300">
          <p>Interval: Every {systemConfig.monitoring_interval_hours || 6} hours</p>
          {getTimeUntilNext() && (
            <p>Next check: {getTimeUntilNext()}</p>
          )}
          {systemConfig.last_global_check && (
            <p className="text-gray-400">
              Last check: {(() => {
                try {
                  const date = new Date(systemConfig.last_global_check);
                  return isNaN(date.getTime()) 
                    ? 'Invalid date' 
                    : date.toLocaleString();
                } catch {
                  return 'Invalid date';
                }
              })()}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default SchedulingStatusCard;
