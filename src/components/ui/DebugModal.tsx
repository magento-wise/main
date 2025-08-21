import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertCircle, Info, CheckCircle, XCircle } from 'lucide-react';

interface DebugModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'error' | 'warning';
  showDebugInfo?: boolean;
  debugInfo?: any;
}

export const DebugModal: React.FC<DebugModalProps> = ({
  isOpen,
  onClose,
  title,
  message,
  type = 'info',
  showDebugInfo = false,
  debugInfo
}) => {
  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-500" />;
    }
  };

  const getTitleColor = () => {
    switch (type) {
      case 'success':
        return 'text-green-400';
      case 'error':
        return 'text-red-400';
      case 'warning':
        return 'text-yellow-400';
      default:
        return 'text-blue-400';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className={`flex items-center gap-2 ${getTitleColor()}`}>
            {getIcon()}
            {title}
          </DialogTitle>
          <DialogDescription className="text-gray-300">
            {message}
          </DialogDescription>
        </DialogHeader>
        
        {showDebugInfo && debugInfo && (
          <div className="mt-4 p-3 bg-gray-800 rounded border border-gray-700">
            <h4 className="text-sm font-medium text-gray-300 mb-2">Debug Information:</h4>
            <pre className="text-xs text-gray-400 overflow-auto max-h-32">
              {JSON.stringify(debugInfo, null, 2)}
            </pre>
          </div>
        )}
        
        <div className="flex justify-end mt-4">
          <Button onClick={onClose} variant="outline">
            OK
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
