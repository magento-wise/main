
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Copy } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface LivePreviewContentProps {
  content: string;
  onRegenerate: () => void;
}

const LivePreviewContent: React.FC<LivePreviewContentProps> = ({ content, onRegenerate }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setIsCopied(true);
      toast({
        title: "Copied!",
        description: "Content preview copied to clipboard",
      });
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Unable to copy to clipboard",
        variant: "destructive"
      });
    }
  };

  return (
    <>
      <div className="bg-black/30 p-4 rounded-lg max-h-96 overflow-y-auto transition-all duration-300">
        <pre className="text-sm text-gray-200 whitespace-pre-wrap font-mono">
          {content}
        </pre>
      </div>
      
      <Button
        onClick={handleCopy}
        variant="outline"
        size="sm"
        className="mt-4 w-full bg-gray-200 hover:bg-gray-300 text-gray-800 border-gray-300 focus:ring-2 focus:ring-blue-500"
      >
        <Copy className="w-4 h-4 mr-2" />
        {isCopied ? 'Copied!' : 'Copy Preview'}
      </Button>

      <div className="mt-2 flex justify-center">
        <p className="text-xs text-gray-400">
          ✨ Live preview - updates as you type
        </p>
      </div>
    </>
  );
};

export default LivePreviewContent;
