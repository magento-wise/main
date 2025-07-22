
import React, { useState } from 'react';
import { Save } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SupportForm } from './SupportForm';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupportModal = ({ isOpen, onClose }: SupportModalProps) => {
  const [autoSaved, setAutoSaved] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            Need Help?
            {autoSaved && (
              <span className="text-sm text-purple-500 flex items-center gap-1 animate-fade-in">
                <Save className="h-3 w-3" />
                Draft saved
              </span>
            )}
          </DialogTitle>
          <DialogDescription>
            Submit a support ticket and we'll help you resolve any issues you're experiencing.
          </DialogDescription>
        </DialogHeader>

        <SupportForm 
          onClose={onClose}
          autoSaved={autoSaved}
          onAutoSaveChange={setAutoSaved}
        />
      </DialogContent>
    </Dialog>
  );
};
