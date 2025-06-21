
import React from 'react';
import { Button } from '@/components/ui/button';
import { Play, Clock, TestTube } from 'lucide-react';
import QuotaResetButton from './QuotaResetButton';

interface MonitoringActionButtonsProps {
  isRunning: boolean;
  isTestingCron: boolean;
  runMonitoring: () => void;
  triggerScheduledCheck: () => void;
  testCronSchedule: () => void;
}

const MonitoringActionButtons = ({
  isRunning,
  isTestingCron,
  runMonitoring,
  triggerScheduledCheck,
  testCronSchedule
}: MonitoringActionButtonsProps) => {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Button
          onClick={runMonitoring}
          disabled={isRunning}
          className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800"
        >
          <Play className="w-4 h-4 mr-2" />
          {isRunning ? 'Running...' : 'Manual Check'}
        </Button>
        
        <Button
          onClick={triggerScheduledCheck}
          variant="outline"
          className="border-white/20 text-white hover:bg-white/10"
        >
          <Clock className="w-4 h-4 mr-2" />
          Check Schedule
        </Button>

        <Button
          onClick={testCronSchedule}
          disabled={isTestingCron}
          variant="outline"
          className="border-green-500/30 text-green-400 hover:bg-green-500/10"
        >
          <TestTube className="w-4 h-4 mr-2" />
          {isTestingCron ? 'Testing...' : 'Test Cron'}
        </Button>
      </div>
      
      <div className="flex justify-center">
        <QuotaResetButton />
      </div>
    </div>
  );
};

export default MonitoringActionButtons;
