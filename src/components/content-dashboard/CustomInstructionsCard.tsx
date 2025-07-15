import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ChevronDown, ChevronUp, Brain, Save, Info } from 'lucide-react';
import { useCustomInstructions } from '@/hooks/useCustomInstructions';
import { format } from 'date-fns';

interface CustomInstructionsCardProps {
  userId: string;
  customerId: string;
}

const CustomInstructionsCard: React.FC<CustomInstructionsCardProps> = ({ userId, customerId }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const {
    customInstructions,
    setCustomInstructions,
    originalInstructions,
    loading: isLoading,
    saving: isSaving,
    lastUpdated,
    saveCustomInstructions,
    hasChanges,
  } = useCustomInstructions();

  const handleSave = async () => {
    try {
      await saveCustomInstructions(customInstructions);
    } catch (error) {
      // Error is handled in the hook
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
                  <span>Last updated: {format(new Date(lastUpdated), 'MMM d, yyyy at h:mm a')}</span>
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
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CustomInstructionsCard;