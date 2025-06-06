
import React from 'react';
import { Button } from '@/components/ui/button';
import { Eye } from 'lucide-react';

interface MobilePreviewToggleProps {
  isVisible: boolean;
  onToggle: () => void;
}

const MobilePreviewToggle: React.FC<MobilePreviewToggleProps> = ({ isVisible, onToggle }) => {
  return (
    <div className="lg:hidden mb-4">
      <Button
        onClick={onToggle}
        variant="outline"
        className="bg-gray-200 hover:bg-gray-300 text-gray-800 border-gray-300"
      >
        <Eye className="w-4 h-4 mr-2" />
        {isVisible ? 'Hide' : 'Show'} Preview
      </Button>
    </div>
  );
};

export default MobilePreviewToggle;
