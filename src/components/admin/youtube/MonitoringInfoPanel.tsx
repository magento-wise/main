
import React from 'react';
import { Clock } from 'lucide-react';

const MonitoringInfoPanel = () => {
  return (
    <div className="text-xs text-gray-400 mt-4 p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
      <div className="flex items-start">
        <Clock className="w-4 h-4 mr-2 text-blue-400 mt-0.5 flex-shrink-0" />
        <div>
          <p className="font-medium text-blue-400 mb-1">Automatic Monitoring</p>
          <p>The system runs automatically based on your configured interval. Use manual triggers for immediate testing or when adding new channels.</p>
        </div>
      </div>
    </div>
  );
};

export default MonitoringInfoPanel;
