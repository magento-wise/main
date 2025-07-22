import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/components/ui/use-toast';

const FixStuckArticles = () => {
  const [isFixing, setIsFixing] = useState(false);

  const handleFixStuckArticles = async () => {
    setIsFixing(true);
    try {
      const { data, error } = await supabase.functions.invoke('fix-stuck-articles', {
        body: {}
      });

      if (error) {
        throw error;
      }

      if (data.success && data.summary?.totalFixed > 0) {
        toast({
          title: "✅ Fixed Stuck Articles",
          description: `Successfully fixed ${data.summary.totalFixed} articles that were stuck in generating status.`,
          duration: 5000
        });
      } else {
        toast({
          title: "No Issues Found",
          description: "No stuck articles were found.",
          duration: 3000
        });
      }

      // Refresh the page to show updated statuses
      setTimeout(() => {
        window.location.reload();
      }, 2000);

    } catch (error) {
      console.error('Error fixing stuck articles:', error);
      toast({
        title: "Error",
        description: "Failed to fix stuck articles. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsFixing(false);
    }
  };

  return (
    <div className="mb-4 p-4 bg-orange-500/10 border border-orange-500/20 rounded-lg">
      <div className="flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-orange-400" />
        <div className="flex-1">
          <h3 className="text-orange-400 font-medium">Stuck Articles Detected</h3>
          <p className="text-sm text-orange-300/80">
            Some articles have been generating for too long. Click to fix them.
          </p>
        </div>
        <Button
          onClick={handleFixStuckArticles}
          disabled={isFixing}
          variant="outline"
          className="border-orange-500/20 text-orange-400 hover:bg-orange-500/10"
        >
          {isFixing ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Fix Stuck Articles
        </Button>
      </div>
    </div>
  );
};

export default FixStuckArticles;