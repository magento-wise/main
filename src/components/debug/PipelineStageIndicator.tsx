import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface StageCount {
  stage: string;
  count: number;
  isProcessing: boolean;
}

export const PipelineStageIndicator: React.FC<{ stage: string }> = ({ stage }) => {
  const { user } = useAuth();
  const [stageCount, setStageCount] = useState<StageCount | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchStageCount = async () => {
    if (!user) return;

    try {
      setIsLoading(true);

      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) return;

      // Get count for specific stage
      const { data: articles, error } = await supabase
        .from('articles')
        .select('id, workflow_stage, status, content')
        .eq('customer_id', customer.id)
        .eq('workflow_stage', stage);

      if (!error && articles) {
        // Count ALL articles in this stage
        const totalArticles = articles.length;
        
        // Show spinning wheel only for articles actively processing (no content yet)
        const processingArticles = articles.filter(article => !article.content);
        const isProcessing = processingArticles.some(article =>
          article.status === 'generating' ||
          article.status === 'pending'
        );

        console.log(`PipelineStageIndicator: ${stage} - Total: ${totalArticles}, Processing: ${processingArticles.length}, IsProcessing: ${isProcessing}`);
        
        setStageCount({
          stage,
          count: totalArticles,
          isProcessing
        });
      } else {
        console.log(`PipelineStageIndicator: ${stage} - Error:`, error);
      }
    } catch (error) {
      console.error('Error fetching stage count:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStageCount();
    const interval = setInterval(fetchStageCount, 5000); // Check every 5 seconds
    return () => clearInterval(interval);
  }, [user, stage]);

  // Only show for owner
  if (user?.email !== 'yacov@ygl.co.il') {
    return null;
  }

  // Always show for debugging, even if count is 0
  if (!stageCount) {
    return (
      <div className="absolute top-1 right-2 flex flex-col items-end gap-1">
        <Badge 
          variant="secondary" 
          className="text-xs bg-slate-700/80 text-slate-300 border-slate-600/50"
        >
          ...
        </Badge>
      </div>
    );
  }

  return (
    <div className="absolute top-1 right-2 flex flex-col items-end gap-1">
      <Badge 
        variant="secondary" 
        className="text-xs bg-slate-700/80 text-slate-300 border-slate-600/50"
      >
        {stageCount.count}
      </Badge>
      {stageCount.isProcessing && (
        <Loader2 className="w-3 h-3 animate-spin text-blue-400" />
      )}
    </div>
  );
}; 