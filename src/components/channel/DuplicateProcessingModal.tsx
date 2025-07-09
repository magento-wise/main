import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Calendar, Video } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface DuplicateProcessingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  timeRangeLabel: string;
  channelName: string;
  lastProcessedAt: string;
  videosProcessedLast: number;
}

export const DuplicateProcessingModal = ({
  isOpen,
  onClose,
  onConfirm,
  timeRangeLabel,
  channelName,
  lastProcessedAt,
  videosProcessedLast
}: DuplicateProcessingModalProps) => {
  const processedDate = lastProcessedAt ? new Date(lastProcessedAt) : new Date();
  const relativeTime = processedDate && !isNaN(processedDate.getTime()) ? formatDistanceToNow(processedDate, { addSuffix: true }) : 'Unknown';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Already Processed
          </DialogTitle>
          <DialogDescription className="text-left space-y-3">
            <div className="space-y-2">
              <p>
                <strong>{timeRangeLabel}</strong> for <strong>{channelName}</strong> has already been processed.
              </p>
              
              <div className="space-y-1 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>Last processed: {relativeTime}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Video className="h-4 w-4" />
                  <span>Videos processed: {videosProcessedLast}</span>
                </div>
              </div>
            </div>
            
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm">
                <strong>Note:</strong> Reprocessing may duplicate existing content or waste API limits. Only proceed if you need to process new videos or retry failed processing.
              </p>
            </div>
          </DialogDescription>
        </DialogHeader>
        
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button onClick={onConfirm} className="w-full sm:w-auto">
            Reprocess Anyway
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};