
import React from 'react';
import { Textarea } from '@/components/ui/textarea';

interface ClaudePromptEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const ClaudePromptEditor = ({ value, onChange }: ClaudePromptEditorProps) => {
  return (
    <Textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="min-h-[500px] bg-white/5 border-white/20 text-white font-mono text-sm"
      placeholder="Enter the Claude enhancement prompt..."
    />
  );
};

export default ClaudePromptEditor;
