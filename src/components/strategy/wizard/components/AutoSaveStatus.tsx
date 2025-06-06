
import React from 'react';
import { Loader } from 'lucide-react';

interface AutoSaveStatusProps {
  status: string;
  lastSaved: Date | null;
}

const AutoSaveStatus: React.FC<AutoSaveStatusProps> = ({ status, lastSaved }) => {
  return (
    <div className="flex justify-between items-center mb-6">
      <div className="text-sm">
        {status === 'saving' && (
          <span className="flex items-center text-yellow-600">
            <Loader className="w-3 h-3 mr-2 animate-spin" />
            Saving...
          </span>
        )}
        {status === 'saved' && (
          <span className="flex items-center text-green-600">
            <svg className="w-3 h-3 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
            </svg>
            Saved {lastSaved?.toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
};

export default AutoSaveStatus;
