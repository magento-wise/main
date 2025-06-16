
import { Button } from '@/components/ui/button';
import { Save, RotateCcw, Loader2 } from 'lucide-react';

interface ContentStrategyActionsProps {
  isLoading: boolean;
  hasUnsavedChanges: boolean;
  onSaveStrategy: () => Promise<void>;
  onResetSettings: () => void;
}

const ContentStrategyActions = ({
  isLoading,
  hasUnsavedChanges,
  onSaveStrategy,
  onResetSettings
}: ContentStrategyActionsProps) => {
  const handleSave = async () => {
    try {
      await onSaveStrategy();
    } catch (error) {
      console.error('Error saving strategy:', error);
    }
  };

  return (
    <div className="flex gap-4 mt-6 pt-6 border-t border-white/10">
      <Button 
        onClick={handleSave}
        disabled={isLoading || !hasUnsavedChanges}
        className="bg-purple-600 hover:bg-purple-700 text-white min-w-[120px]"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="w-4 h-4 mr-2" />
            Save Strategy
          <//>
        )}
      </Button>
      
      <Button 
        onClick={onResetSettings}
        variant="outline" 
        className="border-white/20 text-white hover:bg-white/10"
        disabled={isLoading}
      >
        <RotateCcw className="w-4 h-4 mr-2" />
        Reset to Defaults
      </Button>
      
      {hasUnsavedChanges && (
        <div className="flex items-center text-yellow-400 text-sm ml-2">
          <div className="w-2 h-2 bg-yellow-400 rounded-full mr-2 animate-pulse" />
          Unsaved changes
        </div>
      )}
    </div>
  );
};

export default ContentStrategyActions;
