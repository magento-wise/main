
import React from 'react';
import { Button } from '@/components/ui/button';

interface StickyCTAProps {
  isVisible: boolean;
  onFinish: () => void;
}

const StickyCTA: React.FC<StickyCTAProps> = ({ isVisible, onFinish }) => {
  if (!isVisible) return null;
  
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-purple-900/90 backdrop-blur-md border-t border-white/10 p-4 z-50">
      <div className="max-w-7xl mx-auto flex justify-center">
        <Button
          onClick={onFinish}
          size="lg"
          className="bg-blue-600 hover:bg-blue-700 text-white px-8 focus:ring-2 focus:ring-blue-500"
          aria-label="Start creating content"
        >
          🚀 Start Creating Content
        </Button>
      </div>
    </div>
  );
};

export default StickyCTA;
