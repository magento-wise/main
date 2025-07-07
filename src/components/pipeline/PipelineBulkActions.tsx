import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Globe, Calendar, Edit, Archive, X, 
  CheckSquare, AlertTriangle, Play, Pause,
  Zap, Users, BarChart3, Settings
} from 'lucide-react';

interface PipelineBulkActionsProps {
  selectedCount: number;
  selectedItems: string[];
  onClearSelection: () => void;
}

const PipelineBulkActions: React.FC<PipelineBulkActionsProps> = ({
  selectedCount,
  selectedItems,
  onClearSelection
}) => {
  const [bulkAction, setBulkAction] = useState<string>('');

  const handleBulkAction = (action: string) => {
    console.log(`Performing ${action} on ${selectedCount} items:`, selectedItems);
    // Implement bulk action logic here
    switch (action) {
      case 'publish':
        // Bulk publish logic
        break;
      case 'schedule':
        // Bulk schedule logic
        break;
      case 'edit':
        // Bulk edit logic
        break;
      case 'archive':
        // Bulk archive logic
        break;
      case 'priority-high':
        // Set high priority
        break;
      case 'priority-low':
        // Set low priority
        break;
      default:
        console.log('Unknown action:', action);
    }
  };

  return (
    <Card className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-md border-blue-500/20">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-blue-400" />
              <span className="text-white font-medium">
                {selectedCount} item{selectedCount > 1 ? 's' : ''} selected
              </span>
            </div>

            <div className="h-6 w-px bg-white/20"></div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => handleBulkAction('publish')}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Globe className="w-4 h-4 mr-2" />
                Publish Selected
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('schedule')}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <Calendar className="w-4 h-4 mr-2" />
                Schedule All
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('edit')}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20"
              >
                <Edit className="w-4 h-4 mr-2" />
                Bulk Edit
              </Button>

              {/* Priority Actions */}
              <Select onValueChange={(value) => handleBulkAction(value)}>
                <SelectTrigger className="w-40 bg-white/10 border-white/20 text-white">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    <span>Priority</span>
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="priority-urgent">Set to Urgent</SelectItem>
                  <SelectItem value="priority-high">Set to High</SelectItem>
                  <SelectItem value="priority-normal">Set to Normal</SelectItem>
                  <SelectItem value="priority-low">Set to Low</SelectItem>
                </SelectContent>
              </Select>

              {/* Status Actions */}
              <Select onValueChange={(value) => handleBulkAction(value)}>
                <SelectTrigger className="w-40 bg-white/10 border-white/20 text-white">
                  <div className="flex items-center gap-2">
                    <Settings className="w-4 h-4" />
                    <span>Status</span>
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pause">
                    <div className="flex items-center gap-2">
                      <Pause className="w-4 h-4" />
                      Pause Processing
                    </div>
                  </SelectItem>
                  <SelectItem value="resume">
                    <div className="flex items-center gap-2">
                      <Play className="w-4 h-4" />
                      Resume Processing
                    </div>
                  </SelectItem>
                  <SelectItem value="review">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      Mark for Review
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('archive')}
                className="bg-red-500/20 border-red-500/20 text-red-400 hover:bg-red-500/30"
              >
                <Archive className="w-4 h-4 mr-2" />
                Archive
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Selection Summary */}
            <div className="text-sm text-gray-300">
              <span className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <BarChart3 className="w-4 h-4" />
                  Avg Quality: 8.4/10
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  Est. Traffic: 12.3K/mo
                </span>
              </span>
            </div>

            <div className="h-6 w-px bg-white/20"></div>

            {/* Clear Selection */}
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearSelection}
              className="text-gray-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4 mr-2" />
              Clear Selection
            </Button>
          </div>
        </div>

        {/* Smart Suggestions */}
        <div className="mt-3 pt-3 border-t border-white/10">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-4 text-gray-300">
              <span className="flex items-center gap-1">
                <Zap className="w-3 h-3 text-yellow-400" />
                Smart Suggestion:
              </span>
              <span>
                {selectedCount >= 5 && "Consider scheduling these articles across different days for better SEO impact"}
                {selectedCount < 5 && selectedCount > 1 && "These items can be published together"}
                {selectedCount === 1 && "Single item selected - quick actions available"}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
            >
              Apply Suggestion
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PipelineBulkActions;