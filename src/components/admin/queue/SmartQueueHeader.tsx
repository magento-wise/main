
import React from 'react';
import { Button } from '@/components/ui/button';
import { Settings } from 'lucide-react';

interface SmartQueueHeaderProps {
  onSettingsClick: () => void;
}

export const SmartQueueHeader: React.FC<SmartQueueHeaderProps> = ({ onSettingsClick }) => {
  return (
    <div className="flex justify-between items-center">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Smart Priority Queue</h2>
        <p className="text-gray-300">Intelligent business-driven content processing</p>
      </div>
      <div className="flex space-x-2">
        <Button
          variant="outline"
          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          onClick={onSettingsClick}
        >
          <Settings className="w-4 h-4 mr-2" />
          Queue Settings
        </Button>
      </div>
    </div>
  );
};
