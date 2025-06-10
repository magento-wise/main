
import React from 'react';
import { Check, Clock, AlertCircle } from 'lucide-react';

interface AutoSaveStatusProps {
  isLoading: boolean;
  lastSaved: Date;
}

const AutoSaveStatus: React.FC<AutoSaveStatusProps> = ({
  isLoading,
  lastSaved
}) => {
  const formatLastSaved = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) {
      return 'Just now';
    } else if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    } else {
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours}h ago`;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center text-sm text-gray-300">
        <Clock className="w-4 h-4 mr-2 animate-spin" />
        Saving...
      </div>
    );
  }

  return (
    <div className="flex items-center text-sm text-gray-300">
      <Check className="w-4 h-4 mr-2 text-green-400" />
      Saved {formatLastSaved(lastSaved)}
    </div>
  );
};

export default AutoSaveStatus;
