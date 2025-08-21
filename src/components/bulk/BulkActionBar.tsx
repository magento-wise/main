import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  CheckCircle, 
  XCircle, 
  ArrowRight, 
  Trash2, 
  X,
  RefreshCw
} from 'lucide-react';
import { useBulkSelection } from '@/contexts/BulkSelectionContext';
import { cn } from '@/lib/utils';

interface BulkActionBarProps {
  onApprove?: any; // React Query mutation
  onReject?: any; // React Query mutation
  onMoveToNext?: any; // React Query mutation
  onDelete?: any; // React Query mutation
  onClose?: () => void;
  showApprove?: boolean;
  showReject?: boolean;
  showMoveToNext?: boolean;
  showDelete?: boolean;
  stage?: string;
  className?: string;
}

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  onApprove,
  onReject,
  onMoveToNext,
  onDelete,
  onClose,
  showApprove = true,
  showReject = true,
  showMoveToNext = true,
  showDelete = true,
  stage,
  className
}) => {
  const { selectedCount, clearSelection, isProcessing } = useBulkSelection();

  const handleClose = () => {
    clearSelection();
    onClose?.();
  };

  // Safe click handlers that check if the mutation exists and has a mutate method
  const handleApprove = () => {
    if (onApprove && typeof onApprove.mutate === 'function') {
      onApprove.mutate();
    }
  };

  const handleReject = () => {
    if (onReject && typeof onReject.mutate === 'function') {
      onReject.mutate();
    }
  };

  const handleMoveToNext = () => {
    if (onMoveToNext && typeof onMoveToNext.mutate === 'function') {
      onMoveToNext.mutate();
    }
  };

  const handleDelete = () => {
    if (onDelete && typeof onDelete.mutate === 'function') {
      onDelete.mutate();
    }
  };

  if (selectedCount === 0) {
    return null;
  }

  return (
    <div className={cn(
      "fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 animate-slide-in-bottom",
      className
    )}>
      <Card className="bg-background/95 backdrop-blur-sm border shadow-lg">
        <div className="flex items-center gap-4 p-4">
          {/* Selection Info */}
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
              {selectedCount} selected
            </Badge>
            {stage && (
              <span className="text-sm text-muted-foreground">
                in {stage}
              </span>
            )}
          </div>

          <Separator orientation="vertical" className="h-6" />

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {showApprove && onApprove && (
              <Button
                onClick={handleApprove}
                disabled={isProcessing || onApprove.isPending}
                size="sm"
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {isProcessing || onApprove.isPending ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle className="h-4 w-4 mr-2" />
                )}
                Approve
              </Button>
            )}

            {showReject && onReject && (
              <Button
                onClick={handleReject}
                disabled={isProcessing || onReject.isPending}
                size="sm"
                variant="destructive"
              >
                {isProcessing || onReject.isPending ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4 mr-2" />
                )}
                Reject
              </Button>
            )}

            {showMoveToNext && onMoveToNext && (
              <Button
                onClick={handleMoveToNext}
                disabled={isProcessing || onMoveToNext.isPending}
                size="sm"
                variant="outline"
                className="border-primary text-primary hover:bg-primary/10"
              >
                {isProcessing || onMoveToNext.isPending ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4 mr-2" />
                )}
                Next Stage
              </Button>
            )}

            {showDelete && onDelete && (
              <Button
                onClick={handleDelete}
                disabled={isProcessing || onDelete.isPending}
                size="sm"
                variant="outline"
                className="border-destructive text-destructive hover:bg-destructive/10"
              >
                {isProcessing || onDelete.isPending ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                Delete
              </Button>
            )}
          </div>

          <Separator orientation="vertical" className="h-6" />

          {/* Close Button */}
          <Button
            onClick={handleClose}
            disabled={isProcessing}
            size="sm"
            variant="ghost"
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
};