import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  RotateCcw, 
  Download, 
  Upload, 
  Trash2, 
  FileText,
  Users,
  AlertTriangle
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface BulkActionsToolbarProps {
  selectedUsers: string[];
  totalUsers: number;
  onBulkReset: () => Promise<void>;
  onBulkExport: () => Promise<void>;
  onBulkImport: (file: File) => Promise<void>;
  onClearSelection: () => void;
  isLoading?: boolean;
}

const BulkActionsToolbar: React.FC<BulkActionsToolbarProps> = ({
  selectedUsers,
  totalUsers,
  onBulkReset,
  onBulkExport,
  onBulkImport,
  onClearSelection,
  isLoading = false
}) => {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [actionType, setActionType] = useState<'reset' | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onBulkImport(file);
      event.target.value = ''; // Reset input
    }
  };

  const handleBulkAction = async (action: 'reset') => {
    setActionType(action);
    setShowConfirmDialog(true);
  };

  const confirmAction = async () => {
    if (actionType === 'reset') {
      await onBulkReset();
    }
    setShowConfirmDialog(false);
    setActionType(null);
  };

  if (selectedUsers.length === 0) return null;

  return (
    <>
      <Card className="bg-blue-500/10 backdrop-blur-md border-blue-500/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" />
                <span className="text-white font-medium">
                  {selectedUsers.length} user{selectedUsers.length !== 1 ? 's' : ''} selected
                </span>
                <Badge variant="outline" className="text-blue-400 border-blue-400/50">
                  {Math.round((selectedUsers.length / totalUsers) * 100)}% of total
                </Badge>
              </div>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearSelection}
                className="text-gray-400 hover:text-white hover:bg-white/10"
              >
                Clear Selection
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={onBulkExport}
                disabled={isLoading}
                className="border-green-500/50 text-green-400 hover:bg-green-500/10"
              >
                <Download className="w-4 h-4 mr-2" />
                Export Selected
              </Button>

              <div className="relative">
                <input
                  type="file"
                  accept=".json,.txt"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={isLoading}
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isLoading}
                  className="border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Import Prompts
                </Button>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleBulkAction('reset')}
                disabled={isLoading}
                className="border-red-500/50 text-red-400 hover:bg-red-500/10"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset to Default
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="bg-gray-900 border-white/20 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-5 h-5" />
              Confirm Bulk Action
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              This action will affect {selectedUsers.length} selected user{selectedUsers.length !== 1 ? 's' : ''}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {actionType === 'reset' && (
              <Alert className="bg-red-500/10 border-red-500/20">
                <AlertTriangle className="h-4 w-4 text-red-400" />
                <AlertDescription className="text-red-200">
                  <strong>Warning:</strong> This will reset all selected users' custom prompts to the platform default. 
                  This action cannot be undone. All custom prompt configurations will be permanently lost.
                </AlertDescription>
              </Alert>
            )}

            <div className="bg-white/5 rounded-lg p-3">
              <h4 className="text-white font-medium mb-2">Affected Users:</h4>
              <div className="text-sm text-gray-300">
                {selectedUsers.length} user{selectedUsers.length !== 1 ? 's' : ''} will have their 
                {actionType === 'reset' ? ' prompts reset to default' : ' prompts modified'}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowConfirmDialog(false)}
                className="border-white/20 text-white hover:bg-white/10"
              >
                Cancel
              </Button>
              
              <Button
                onClick={confirmAction}
                disabled={isLoading}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {isLoading ? (
                  <>
                    <AlertTriangle className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Confirm Reset
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default BulkActionsToolbar;