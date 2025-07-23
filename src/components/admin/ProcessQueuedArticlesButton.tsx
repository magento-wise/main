import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Zap, Loader2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { processQueuedArticles } from '@/utils/processQueuedArticles';

const ProcessQueuedArticlesButton = () => {
  const [isProcessing, setIsProcessing] = useState(false);

  const handleProcessQueued = async () => {
    setIsProcessing(true);
    
    try {
      await processQueuedArticles();
      
      toast({
        title: "Success",
        description: "Queued articles have been processed successfully"
      });
    } catch (error: any) {
      console.error('Failed to process queued articles:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to process queued articles",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Button
      onClick={handleProcessQueued}
      disabled={isProcessing}
      className="bg-orange-600 hover:bg-orange-700"
    >
      {isProcessing ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Processing...
        </>
      ) : (
        <>
          <Zap className="w-4 h-4 mr-2" />
          Process Queued Articles
        </>
      )}
    </Button>
  );
};

export default ProcessQueuedArticlesButton;