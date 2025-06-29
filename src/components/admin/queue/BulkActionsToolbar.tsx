
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Play, Pause, TrendingUp, X } from 'lucide-react';

interface BulkActionsToolbarProps {
  selectedCount: number;
  selectedItems: string[];
  onBulkOperation: (params: { itemIds: string[]; operation: 'pause' | 'resume' | 'prioritize' | 'urgency'; value?: string | number }) => void;
  onClearSelection: () => void;
}

export const BulkActionsToolbar: React.FC<BulkActionsToolbarProps> = ({
  selectedCount,
  selectedItems,
  onBulkOperation,
  onClearSelection
}) => {
  const handleUrgencyChange = (urgencyLevel: string) => {
    onBulkOperation({ itemIds: selectedItems, operation: 'urgency', value: urgencyLevel });
  };

  return (
    <Card className="bg-blue-500/20 backdrop-blur-md border-blue-500/50">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <span className="text-white font-medium">
              {selectedCount} item{selectedCount > 1 ? 's' : ''} selected
            </span>
            
            <div className="flex items-center space-x-2">
              <Button
                size="sm"
                variant="outline"
                className="bg-green-500/20 border-green-500/50 text-green-400 hover:bg-green-500/30"
                onClick={() => onBulkOperation({ itemIds: selectedItems, operation: 'resume' })}
              >
                <Play className="w-4 h-4 mr-1" />
                Resume
              </Button>

              <Button
                size="sm"
                variant="outline"
                className="bg-orange-500/20 border-orange-500/50 text-orange-400 hover:bg-orange-500/30"
                onClick={() => onBulkOperation({ itemIds: selectedItems, operation: 'pause' })}
              >
                <Pause className="w-4 h-4 mr-1" />
                Pause
              </Button>

              <Button
                size="sm"
                variant="outline"
                className="bg-red-500/20 border-red-500/50 text-red-400 hover:bg-red-500/30"
                onClick={() => onBulkOperation({ itemIds: selectedItems, operation: 'prioritize' })}
              >
                <TrendingUp className="w-4 h-4 mr-1" />
                Prioritize
              </Button>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-gray-300 text-sm">Set Urgency:</span>
              <Select onValueChange={handleUrgencyChange}>
                <SelectTrigger className="w-32 bg-white/10 border-white/20">
                  <SelectValue placeholder="Select..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            size="sm"
            variant="ghost"
            className="text-gray-400 hover:text-white"
            onClick={onClearSelection}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
