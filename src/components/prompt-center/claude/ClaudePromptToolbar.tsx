
import React from 'react';
import { Button } from '@/components/ui/button';
import { Copy, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ClaudePromptToolbarProps {
  prompt: string;
  onReset: () => void;
}

const ClaudePromptToolbar = ({ prompt, onReset }: ClaudePromptToolbarProps) => {
  const { toast } = useToast();

  const copyToClipboard = () => {
    navigator.clipboard.writeText(prompt);
    toast({
      title: "Copied to clipboard",
      description: "The prompt has been copied to your clipboard"
    });
  };

  return (
    <div className="flex items-center justify-between">
      <div className="text-sm text-gray-300">
        Available template variables: <code className="bg-slate-800 px-1 rounded">{"{{customer.company}}"}</code>, 
        <code className="bg-slate-800 px-1 rounded ml-1">{"{{language}}"}</code>, 
        <code className="bg-slate-800 px-1 rounded ml-1">{"{{article.title}}"}</code>, 
        <code className="bg-slate-800 px-1 rounded ml-1">{"{{article.content}}"}</code>
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={copyToClipboard}
          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          <Copy className="w-4 h-4 mr-2" />
          Copy
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={onReset}
          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Reset to Default
        </Button>
      </div>
    </div>
  );
};

export default ClaudePromptToolbar;
