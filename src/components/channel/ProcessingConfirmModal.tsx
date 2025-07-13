import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Clock, AlertTriangle, Film, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface ProcessingConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  videoCount: number;
  timeRangeLabel: string;
}

export function ProcessingConfirmModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  videoCount, 
  timeRangeLabel 
}: ProcessingConfirmModalProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [durationSettings, setDurationSettings] = useState({
    min_duration_seconds: 480,
    exclude_shorts: false,
    shorts_max_duration_seconds: 60
  });
  
  // Load duration settings with real-time updates
  useEffect(() => {
    const loadDurationSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('youtube_duration_settings')
          .select('*')
          .limit(1)
          .single();
        
        if (data && !error) {
          setDurationSettings({
            min_duration_seconds: data.min_duration_seconds || 480,
            exclude_shorts: data.exclude_shorts || false,
            shorts_max_duration_seconds: data.shorts_max_duration_seconds || 60
          });
        }
      } catch (error) {
        console.error('Error loading duration settings:', error);
      }
    };

    if (isOpen) {
      loadDurationSettings();

      // Set up real-time subscription for criteria updates
      const channel = supabase
        .channel('duration-settings-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'youtube_duration_settings'
          },
          () => {
            console.log('Duration settings updated, reloading...');
            loadDurationSettings();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [isOpen]);
  
  // Calculate estimated time: ~12 seconds per video, converted to minutes
  const estimatedTime = Math.ceil(videoCount * 12 / 60);
  const isLargeBatch = videoCount > 10;

  const handleConfirm = async () => {
    setIsProcessing(true);
    try {
      await onConfirm();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Film className="h-5 w-5 text-primary" />
            Process Content Batch
          </DialogTitle>
          <DialogDescription asChild>
            <div className="space-y-4 text-sm">
              <p>
                Ready to process <span className="font-semibold text-foreground">{videoCount}</span> videos from {timeRangeLabel}?
              </p>
              
              <p>
                This will generate <span className="font-semibold text-foreground">{videoCount}</span> article previews for your review.
              </p>
              
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>Estimated processing time: <span className="font-medium">{estimatedTime}</span> minutes</span>
              </div>

              {/* Duration Criteria Information */}
              <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                <div className="text-blue-700 dark:text-blue-300 text-sm space-y-1">
                  <p><strong>Processing Criteria:</strong></p>
                  <ul className="list-disc list-inside space-y-1 text-xs">
                    <li>Minimum duration: {Math.floor(durationSettings.min_duration_seconds / 60)} minutes</li>
                    {durationSettings.exclude_shorts && (
                      <li>Excludes YouTube Shorts (under {durationSettings.shorts_max_duration_seconds}s)</li>
                    )}
                    <li>Videos not already processed</li>
                  </ul>
                  <p className="text-xs mt-1 opacity-75">
                    Note: Videos not meeting these criteria will be automatically filtered out.
                  </p>
                </div>
              </div>
              
              {isLargeBatch && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                  <p className="text-amber-700 dark:text-amber-300 text-sm">
                    <strong>Note:</strong> Large batches are automatically split into smaller chunks for reliability.
                  </p>
                </div>
              )}
            </div>
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex justify-end gap-3 mt-6">
          <Button 
            variant="outline" 
            onClick={onClose}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={isProcessing}
            className="min-w-[120px]"
          >
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                Processing...
              </>
            ) : (
              'Start Processing'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}