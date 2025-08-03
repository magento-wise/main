import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { ChevronDown, ChevronUp, Brain, Save, Info, History } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface CustomInstructionsCardProps {
  userId: string;
  customerId: string;
  articleId: string;
}

interface InstructionHistory {
  id: string;
  custom_prompt_content: string;
  updated_at: string;
  created_at: string;
}

const CustomInstructionsCard: React.FC<CustomInstructionsCardProps> = ({ userId, customerId, articleId }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [customInstructions, setCustomInstructions] = useState('');
  const [originalInstructions, setOriginalInstructions] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [instructionHistory, setInstructionHistory] = useState<InstructionHistory[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const { toast } = useToast();

  const hasChanges = customInstructions !== originalInstructions;

  // Fetch existing custom instructions
  useEffect(() => {
    const fetchCustomInstructions = async () => {
      if (!userId || !customerId || !articleId) return;
      
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('user_prompt_overrides')
          .select('custom_prompt_content, updated_at')
          .eq('user_id', userId)
          .eq('customer_id', customerId)
          .eq('prompt_type', 'content_generation')
          .eq('is_active', true)
          .eq('metadata->>article_id', articleId)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          throw error;
        }

        if (data) {
          setCustomInstructions(data.custom_prompt_content || '');
          setOriginalInstructions(data.custom_prompt_content || '');
          setLastUpdated(data.updated_at);
        }
      } catch (error) {
        console.error('Error fetching custom instructions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCustomInstructions();
  }, [userId, customerId, articleId]);

  // Fetch instruction history
  useEffect(() => {
    const fetchInstructionHistory = async () => {
      if (!userId || !customerId || !articleId) return;
      
      setIsHistoryLoading(true);
      try {
        const { data, error } = await supabase
          .from('user_prompt_overrides')
          .select('id, custom_prompt_content, updated_at, created_at')
          .eq('user_id', userId)
          .eq('customer_id', customerId)
          .eq('prompt_type', 'content_generation')
          .eq('metadata->>article_id', articleId)
          .order('created_at', { ascending: false })
          .limit(10);

        if (error) {
          throw error;
        }

        setInstructionHistory(data || []);
      } catch (error) {
        console.error('Error fetching instruction history:', error);
      } finally {
        setIsHistoryLoading(false);
      }
    };

    fetchInstructionHistory();
  }, [userId, customerId, articleId]);

  const handleSave = async () => {
    if (!userId || !customerId || !articleId) return;
    
    setIsSaving(true);
    try {
      // First, mark any existing active records as inactive for this article
      const { error: deactivateError } = await supabase
        .from('user_prompt_overrides')
        .update({ is_active: false })
        .eq('user_id', userId)
        .eq('customer_id', customerId)
        .eq('prompt_type', 'content_generation')
        .eq('is_active', true)
        .eq('metadata->>article_id', articleId);

      if (deactivateError) throw deactivateError;

      // Create a unique prompt name with timestamp to avoid constraint violation
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const uniquePromptName = `Custom Content Generation Instructions - ${articleId}-${timestamp}`;

      // Always insert a new record for this specific article
      const { error: insertError } = await supabase
        .from('user_prompt_overrides')
        .insert({
          user_id: userId,
          customer_id: customerId,
          prompt_type: 'content_generation',
          prompt_name: uniquePromptName,
          custom_prompt_content: customInstructions,
          is_active: true,
          metadata: {
            source: 'dashboard',
            updated_from: 'awaiting_final_approval_card',
            article_id: articleId
          }
        });

      if (insertError) throw insertError;

      setOriginalInstructions(customInstructions);
      setLastUpdated(new Date().toISOString());
      
      // Refresh history after saving for this article
      const { data: historyData } = await supabase
        .from('user_prompt_overrides')
        .select('id, custom_prompt_content, updated_at, created_at')
        .eq('user_id', userId)
        .eq('customer_id', customerId)
        .eq('prompt_type', 'content_generation')
        .eq('metadata->>article_id', articleId)
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (historyData) {
        setInstructionHistory(historyData);
      }
      
      toast({
        title: "Instructions Saved",
        description: "Your custom AI instructions have been updated and will affect all future content generation.",
      });
    } catch (error) {
      console.error('Error saving custom instructions:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save your custom instructions. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    setCustomInstructions(originalInstructions);
  };

  return (
    <Card className="mt-4 border-blue-200 bg-blue-50/50">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-blue-600" />
            <span className="font-medium text-blue-900">Customize AI Instructions</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="w-4 h-4 text-blue-500 cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p>These instructions help guide the AI for future articles.<br/>
                Tailor them to your tone, audience, or style preferences.</p>
              </TooltipContent>
            </Tooltip>
          </div>
          
          <div className="flex items-center gap-2">
            {hasChanges && (
              <Badge variant="outline" className="text-amber-600 border-amber-300">
                Unsaved changes
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-blue-600 hover:text-blue-800"
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {isExpanded && (
          <div className="mt-4 space-y-3">
            <Textarea
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder="Add or adjust your personal instructions for content generation...

Example: 'Please always use an informal and friendly tone, use short bullet lists, and focus on actionable tips for SMB owners. Avoid technical jargon and always include a call-to-action at the end.'"
              className="min-h-[100px] resize-none bg-white border-blue-200 focus:border-blue-400"
              disabled={isLoading}
            />
            
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500">
                {lastUpdated && (
                  <span>Last updated: {format(new Date(lastUpdated), 'MMM d, yyyy \'at\' h:mm a')}</span>
                )}
              </div>
              
              <div className="flex gap-2">
                {hasChanges && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDiscard}
                    disabled={isSaving}
                  >
                    Discard
                  </Button>
                )}
                <Button
                  onClick={handleSave}
                  disabled={!hasChanges || isSaving}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {isSaving ? 'Saving...' : 'Save Instructions'}
                </Button>
              </div>
            </div>
            
            {/* Custom Instructions History */}
            {instructionHistory.length > 0 && (
              <div className="mt-6">
                <Separator className="mb-4" />
                <div className="flex items-center gap-2 mb-3">
                  <History className="w-4 h-4 text-blue-600" />
                  <span className="font-medium text-blue-900">Custom Instructions History</span>
                </div>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {isHistoryLoading ? (
                    <div className="text-sm text-gray-500 text-center py-4">Loading history...</div>
                  ) : (
                    instructionHistory.map((instruction) => (
                      <div key={instruction.id} className="p-3 bg-white rounded-lg border border-gray-200">
                         <div className="flex items-center justify-between mb-2">
                           <span className="text-xs text-gray-500">
                             {format(new Date(instruction.created_at), 'MMM d, yyyy \'at\' h:mm a')}
                           </span>
                           {instruction.updated_at !== instruction.created_at && (
                             <span className="text-xs text-amber-600">
                               Updated: {format(new Date(instruction.updated_at), 'MMM d, yyyy \'at\' h:mm a')}
                             </span>
                           )}
                         </div>
                        <p className="text-sm text-gray-700 leading-relaxed">
                          {instruction.custom_prompt_content}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CustomInstructionsCard;