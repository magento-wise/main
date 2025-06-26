
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Target, Brain } from 'lucide-react';

interface ContentGoalsProps {
  contentGoal: string;
  customPrompt: string;
  enableLLMO: boolean;
  onContentGoalChange: (goal: string) => void;
  onCustomPromptChange: (prompt: string) => void;
  onEnableLLMOChange: (enabled: boolean) => void;
}

const ContentGoals: React.FC<ContentGoalsProps> = ({ 
  contentGoal, 
  customPrompt,
  enableLLMO,
  onContentGoalChange,
  onCustomPromptChange,
  onEnableLLMOChange
}) => {
  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Target className="w-5 h-5 mr-2" />
            Primary Content Goal
          </CardTitle>
          <CardDescription className="text-gray-300">
            Choose your main content objective - this will adapt your AI content generation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={contentGoal}
            onValueChange={onContentGoalChange}
            className="space-y-3"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="brandBuilding" id="brandBuilding" />
              <Label htmlFor="brandBuilding" className="text-white">
                Brand Building - Focus on storytelling & authority
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="leadGeneration" id="leadGeneration" />
              <Label htmlFor="leadGeneration" className="text-white">
                Lead Generation - Maximize conversions & CTAs
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="seoFocus" id="seoFocus" />
              <Label htmlFor="seoFocus" className="text-white">
                SEO Domination - Keyword-rich, search-optimized
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="communityBuilding" id="communityBuilding" />
              <Label htmlFor="communityBuilding" className="text-white">
                Community Building - Engagement & interaction focus
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="education" id="education" />
              <Label htmlFor="education" className="text-white">
                Product Education - Teaching & how-to content
              </Label>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Brain className="w-5 h-5 mr-2" />
            LLMO (Large Language Model Optimization)
          </CardTitle>
          <CardDescription className="text-gray-300">
            Optimize content for inclusion in AI responses from ChatGPT, Bing Copilot, and Perplexity
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-3">
            <Checkbox
              id="enableLLMO"
              checked={enableLLMO}
              onCheckedChange={onEnableLLMOChange}
            />
            <div className="space-y-1">
              <Label htmlFor="enableLLMO" className="text-white text-sm font-medium cursor-pointer">
                Enable LLMO Text Sequences
              </Label>
              <p className="text-xs text-gray-400">
                Articles will be structured and optimized to be quotable and useful for AI model responses, increasing brand visibility and authority.
              </p>
            </div>
          </div>
          
          {enableLLMO && (
            <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <h4 className="text-white text-sm font-medium mb-2">LLMO Features Enabled:</h4>
              <ul className="text-xs text-gray-300 space-y-1">
                <li>• Natural brand mentions (2-3 times per article)</li>
                <li>• Structured format optimized for AI quotability</li>
                <li>• Expert-tone content suitable for professional guidance</li>
                <li>• FAQ sections for common user queries</li>
                <li>• Comparison frameworks and solution spotlights</li>
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Custom Instructions</CardTitle>
          <CardDescription className="text-gray-300">
            Add specific instructions or focus areas for your content generation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <Label className="text-white">Additional Content Instructions</Label>
            <Textarea
              value={customPrompt}
              onChange={(e) => onCustomPromptChange(e.target.value)}
              placeholder="Add any specific instructions, keywords, or focus areas for your content generation..."
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 min-h-[100px]"
            />
            <p className="text-xs text-gray-400">
              These instructions will be applied to all generated content alongside your other strategy settings.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ContentGoals;
