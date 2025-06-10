
import React from 'react';
import { Clock } from 'lucide-react';

const WizardHeader: React.FC = () => {
  return (
    <div className="text-center mb-8">
      <h1 className="text-3xl font-bold text-white mb-2">
        ✨ Build Your Content Strategy Together
      </h1>
      <div className="flex items-center justify-center space-x-2 text-gray-300">
        <Clock className="w-4 h-4" />
        <span>Takes about 3 minutes</span>
      </div>
    </div>
  );
};

export default WizardHeader;
