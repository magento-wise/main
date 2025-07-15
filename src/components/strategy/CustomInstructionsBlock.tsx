import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Brain, Save, Info, RotateCcw } from 'lucide-react';
import { useCustomInstructions } from '@/hooks/useCustomInstructions';
import { format } from 'date-fns';

const CustomInstructionsBlock: React.FC = () => {
  const {
    customInstructions,
    setCustomInstructions,
    originalInstructions,
    loading,
    saving,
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
    <Card className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 border-slate-700/50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Brain className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <CardTitle className="text-white flex items-center gap-2">
                Custom Instructions
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-4 h-4 text-slate-400 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>These instructions help guide the AI for all future content generation.<br/>
                    Tailor them to your tone, audience, or style preferences.</p>
                  </TooltipContent>
                </Tooltip>
              </CardTitle>
              <p className="text-slate-400 text-sm mt-1">
                Define how AI should generate content for your brand
              </p>
            </div>
          </div>
          
          {hasChanges && (
            <Badge variant="outline" className="text-amber-400 border-amber-400/50 bg-amber-400/10">
              Unsaved changes
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Textarea
            value={customInstructions}
            onChange={(e) => setCustomInstructions(e.target.value)}
            placeholder="Add your personal instructions for content generation...

Example: 'Please always use an informal and friendly tone, use short bullet lists, and focus on actionable tips for SMB owners. Avoid technical jargon and always include a call-to-action at the end.'"
            className="min-h-[120px] resize-none bg-slate-900/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-blue-500/50 focus:ring-blue-500/20"
            disabled={loading}
          />
          
          <div className="flex items-center justify-between">
            <div className="text-sm text-slate-400">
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
                  disabled={saving}
                  className="border-slate-600 text-slate-300 hover:bg-slate-700"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Discard
                </Button>
              )}
              <Button
                onClick={handleSave}
                disabled={!hasChanges || saving}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Instructions'}
              </Button>
            </div>
          </div>
        </div>

        <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50">
          <h4 className="text-white font-medium mb-2">💡 Tips for effective instructions:</h4>
          <ul className="text-slate-300 text-sm space-y-1">
            <li>• Specify your preferred tone (professional, casual, friendly, etc.)</li>
            <li>• Define your target audience (SMB owners, tech professionals, etc.)</li>
            <li>• Include formatting preferences (bullet points, headers, etc.)</li>
            <li>• Mention any topics to avoid or emphasize</li>
            <li>• Add call-to-action preferences</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default CustomInstructionsBlock;