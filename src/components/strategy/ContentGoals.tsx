
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { Target } from 'lucide-react';

interface ContentGoalsProps {
  contentGoal: string;
  customPrompt: string;
  onContentGoalChange: (goal: string) => void;
  onCustomPromptChange: (prompt: string) => void;
}

const ContentGoals: React.FC<ContentGoalsProps> = ({ 
  contentGoal, 
  customPrompt,
  onContentGoalChange,
  onCustomPromptChange 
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
          <CardTitle className="text-white">Custom Instructions</CardTitle>
          <CardDescription className="text-gray-300">
            Add specific instructions or focus areas for your content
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
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ContentGoals;
