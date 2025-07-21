import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { useBulkSelection } from '@/contexts/BulkSelectionContext';

interface BulkSelectionCheckboxProps {
  itemId: string;
  variant?: 'list' | 'grid';
  className?: string;
  disabled?: boolean;
}

export const BulkSelectionCheckbox: React.FC<BulkSelectionCheckboxProps> = ({
  itemId,
  variant = 'list',
  className,
  disabled = false
}) => {
  const { isSelected, toggleItem, isProcessing } = useBulkSelection();

  const handleCheckedChange = (checked: boolean) => {
    if (!disabled && !isProcessing) {
      toggleItem(itemId);
    }
  };

  return (
    <div
      className={cn(
        "flex items-center justify-center transition-all duration-200",
        variant === 'list' && "mr-3",
        variant === 'grid' && "absolute top-3 left-3 z-10 bg-background/80 backdrop-blur-sm rounded-full p-1",
        disabled && "opacity-50 cursor-not-allowed",
        isSelected(itemId) && variant === 'grid' && "bg-primary/20",
        className
      )}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <Checkbox
        checked={isSelected(itemId)}
        onCheckedChange={handleCheckedChange}
        disabled={disabled || isProcessing}
        className={cn(
          "h-3 w-3 border-2 transition-all duration-200",
          variant === 'grid' && "bg-background/90",
          isSelected(itemId) && "border-primary bg-primary",
          "hover:scale-110 hover:shadow-sm",
          "focus:ring-2 focus:ring-primary/50 focus:ring-offset-2"
        )}
        aria-label={`Select item ${itemId}`}
      />
    </div>
  );
};

interface BulkSelectAllCheckboxProps {
  allIds: string[];
  className?: string;
  disabled?: boolean;
}

export const BulkSelectAllCheckbox: React.FC<BulkSelectAllCheckboxProps> = ({
  allIds,
  className,
  disabled = false
}) => {
  const { selectedItems, selectAll, clearSelection, isProcessing } = useBulkSelection();

  const selectedCount = allIds.filter(id => selectedItems.has(id)).length;
  const isAllSelected = selectedCount === allIds.length && allIds.length > 0;
  const isPartiallySelected = selectedCount > 0 && selectedCount < allIds.length;

  const handleCheckedChange = (checked: boolean) => {
    if (!disabled && !isProcessing) {
      if (checked) {
        selectAll(allIds);
      } else {
        clearSelection();
      }
    }
  };

  return (
    <div
      className={cn(
        "flex items-center gap-2 transition-all duration-200",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <Checkbox
        checked={isAllSelected}
        onCheckedChange={handleCheckedChange}
        disabled={disabled || isProcessing}
        className={cn(
          "h-5 w-5 border-2 transition-all duration-200",
          isAllSelected && "border-primary bg-primary",
          isPartiallySelected && "border-primary bg-primary/50",
          "hover:scale-110 hover:shadow-sm",
          "focus:ring-2 focus:ring-primary/50 focus:ring-offset-2"
        )}
        aria-label={`Select all ${allIds.length} items`}
      />
      <span className="text-sm text-muted-foreground">
        {isAllSelected ? `All ${allIds.length} selected` : 
         isPartiallySelected ? `${selectedCount} of ${allIds.length} selected` : 
         `Select all ${allIds.length}`}
      </span>
    </div>
  );
};