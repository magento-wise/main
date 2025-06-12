
import { Button } from '@/components/ui/button';
import { Save, RotateCcw } from 'lucide-react';

interface ContentStrategyActionsProps {
  isLoading: boolean;
  hasUnsavedChanges: boolean;
  onSaveStrategy: () => void;
  onResetSettings: () => void;
}

const ContentStrategyActions = ({
  isLoading,
  hasUnsavedChanges,
  onSaveStrategy,
  onResetSettings
}: ContentStrategyActionsProps) => {
  return (
    <div className="flex justify-between items-center mt-8 pt-6 border-t border-white/10">
      <Button
        variant="outline"
        onClick={onResetSettings}
        className="border-white/20 text-white hover:bg-white/10"
      >
        <RotateCcw className="w-4 h-4 mr-2" />
        Reset to Defaults
      </Button>
      
      <Button
        onClick={onSaveStrategy}
        disabled={isLoading || !hasUnsavedChanges}
        className="bg-purple-600 hover:bg-purple-700 text-white"
      >
        {isLoading ? (
          <>
            <div className="w-4 h-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full" />
            Saving...
          </>
        ) : (
          <>
            <Save className="w-4 h-4 mr-2" />
            Save Strategy
          </>
        )}
      </Button>
    </div>
  );
};

export default ContentStrategyActions;
