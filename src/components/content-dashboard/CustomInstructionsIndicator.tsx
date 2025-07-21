import React, { useState, useEffect } from 'react';
import { Brain } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { supabase } from '@/integrations/supabase/client';

interface CustomInstructionsIndicatorProps {
  articleId: string;
  customerId: string;
  userId: string;
}

const CustomInstructionsIndicator: React.FC<CustomInstructionsIndicatorProps> = ({ articleId, customerId, userId }) => {
  const [hasCustomInstructions, setHasCustomInstructions] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkCustomInstructions = async () => {
      // Validate all required UUIDs are present and valid
      const isValidUUID = (uuid: string) => {
        if (!uuid || typeof uuid !== 'string') return false;
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        return uuidRegex.test(uuid);
      };

      if (!isValidUUID(userId) || !isValidUUID(customerId) || !isValidUUID(articleId)) {
        console.log('Invalid UUIDs provided:', { userId: userId || 'empty', customerId: customerId || 'empty', articleId: articleId || 'empty' });
        setIsLoading(false);
        return;
      }
      
      try {
        const { data, error } = await supabase
          .from('user_prompt_overrides')
          .select('id')
          .eq('user_id', userId)
          .eq('customer_id', customerId)
          .eq('prompt_type', 'content_generation')
          .eq('is_active', true)
          .eq('metadata->>article_id', articleId)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Error checking custom instructions:', error);
          return;
        }

        setHasCustomInstructions(!!data);
      } catch (error) {
        console.error('Error checking custom instructions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    checkCustomInstructions();
  }, [userId, customerId, articleId]);

  if (isLoading || !hasCustomInstructions) {
    return null;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" className="text-blue-400 border-blue-400 bg-blue-900/30 text-xs">
          <Brain className="w-3 h-3 mr-1" />
          Custom AI
        </Badge>
      </TooltipTrigger>
      <TooltipContent>
        <p>This article has custom AI instructions</p>
      </TooltipContent>
    </Tooltip>
  );
};

export default CustomInstructionsIndicator;