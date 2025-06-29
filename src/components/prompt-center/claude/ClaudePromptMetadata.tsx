
import React from 'react';
import { Button } from '@/components/ui/button';
import { Save, RefreshCw } from 'lucide-react';

interface ClaudePromptMetadataProps {
  prompt: string;
  hasChanges: boolean;
  isSaving: boolean;
  onSave: () => void;
}

const ClaudePromptMetadata = ({ prompt, hasChanges, isSaving, onSave }: ClaudePromptMetadataProps) => {
  return (
    <div className="flex items-center justify-between">
      <div className="text-sm text-gray-400">
        Characters: {prompt.length} | Lines: {prompt.split('\n').length}
      </div>
      <Button
        onClick={onSave}
        disabled={!hasChanges || isSaving}
        className="bg-purple-600 hover:bg-purple-700 text-white"
      >
        {isSaving ? (
          <>
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="w-4 h-4 mr-2" />
            Save Prompt
          </>
        )}
      </Button>
    </div>
  );
};

export default ClaudePromptMetadata;
