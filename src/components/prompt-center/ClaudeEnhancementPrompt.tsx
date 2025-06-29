
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import ClaudePromptHeader from './claude/ClaudePromptHeader';
import ClaudePromptToolbar from './claude/ClaudePromptToolbar';
import ClaudePromptEditor from './claude/ClaudePromptEditor';
import ClaudePromptMetadata from './claude/ClaudePromptMetadata';
import ClaudePromptHelp from './claude/ClaudePromptHelp';
import ClaudePromptLoader from './claude/ClaudePromptLoader';
import { useClaudePrompt } from './claude/useClaudePrompt';

const ClaudeEnhancementPrompt = () => {
  const {
    prompt,
    isLoading,
    isSaving,
    hasChanges,
    handlePromptChange,
    resetToDefault,
    savePrompt
  } = useClaudePrompt();

  if (isLoading) {
    return <ClaudePromptLoader />;
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <ClaudePromptHeader />
      <CardContent className="space-y-4">
        <ClaudePromptToolbar 
          prompt={prompt} 
          onReset={resetToDefault} 
        />

        <ClaudePromptEditor 
          value={prompt} 
          onChange={handlePromptChange} 
        />

        <ClaudePromptMetadata 
          prompt={prompt}
          hasChanges={hasChanges}
          isSaving={isSaving}
          onSave={savePrompt}
        />

        <ClaudePromptHelp />
      </CardContent>
    </Card>
  );
};

export default ClaudeEnhancementPrompt;
