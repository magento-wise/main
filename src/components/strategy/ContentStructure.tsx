
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { BookOpen, MessageCircle, FileText, Edit3, Globe } from 'lucide-react';

interface ContentStructureProps {
  contentDepth: string;
  communicationStyle: string;
  campaignStrategy: string;
  contentLength: string;
  language: string;
  customPrompt: string;
  onContentDepthChange: (depth: string) => void;
  onCommunicationStyleChange: (style: string) => void;
  onCampaignStrategyChange: (strategy: string) => void;
  onContentLengthChange: (length: string) => void;
  onLanguageChange: (lang: string) => void;
  onCustomPromptChange: (prompt: string) => void;
}

const ContentStructure: React.FC<ContentStructureProps> = ({
  contentDepth,
  communicationStyle,
  campaignStrategy,
  contentLength,
  language,
  customPrompt,
  onContentDepthChange,
  onCommunicationStyleChange,
  onCampaignStrategyChange,
  onContentLengthChange,
  onLanguageChange,
  onCustomPromptChange
}) => {
  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <BookOpen className="w-5 h-5 mr-2" />
            Content Depth & Structure
          </CardTitle>
          <CardDescription className="text-gray-300">
            Choose your preferred content type and structure
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={contentDepth}
            onValueChange={onContentDepthChange}
            className="space-y-3"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="overview" id="overview" />
              <Label htmlFor="overview" className="text-white">
                Overview Articles - High-level insights & trends
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="stepByStep" id="stepByStep" />
              <Label htmlFor="stepByStep" className="text-white">
                Step-by-Step Guides - Actionable tutorials
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="deepAnalysis" id="deepAnalysis" />
              <Label htmlFor="deepAnalysis" className="text-white">
                Deep Analysis - Research-heavy, detailed content
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="caseStudies" id="caseStudies" />
              <Label htmlFor="caseStudies" className="text-white">
                Case Studies - Real examples & success stories
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="comparison" id="comparison" />
              <Label htmlFor="comparison" className="text-white">
                Comparison Posts - Product/service comparisons
              </Label>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <MessageCircle className="w-5 h-5 mr-2" />
            Communication Style
          </CardTitle>
          <CardDescription className="text-gray-300">
            Set the formality level and tone
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-white">Language Formality</Label>
              <Select
                value={communicationStyle}
                onValueChange={onCommunicationStyleChange}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white max-w-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-900 border-white/20 text-white">
                  <SelectItem value="formal" className="text-white hover:bg-gray-700">Formal Professional</SelectItem>
                  <SelectItem value="semiformal" className="text-white hover:bg-gray-700">Semi-Formal</SelectItem>
                  <SelectItem value="conversational" className="text-white hover:bg-gray-700">Conversational</SelectItem>
                  <SelectItem value="friendly" className="text-white hover:bg-gray-700">Friendly & Direct</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-white">Content Campaign Strategy</Label>
              <Select
                value={campaignStrategy}
                onValueChange={onCampaignStrategyChange}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white max-w-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-900 border-white/20 text-white">
                  <SelectItem value="standalone" className="text-white hover:bg-gray-700">Standalone Articles</SelectItem>
                  <SelectItem value="contentSeries" className="text-white hover:bg-gray-700">Content Series</SelectItem>
                  <SelectItem value="seasonal" className="text-white hover:bg-gray-700">Seasonal Campaigns</SelectItem>
                  <SelectItem value="productLaunch" className="text-white hover:bg-gray-700">Product Launch Support</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <FileText className="w-5 h-5 mr-2" />
            Content Length & Language
          </CardTitle>
          <CardDescription className="text-gray-300">
            Choose your preferred article length and language
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-white">Outline Length</Label>
              <Select
                value={contentLength}
                onValueChange={onContentLengthChange}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white max-w-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-900 border-white/20 text-white">
                  <SelectItem value="short" className="text-white hover:bg-gray-700">Short (up to 600 words)</SelectItem>
                  <SelectItem value="middle" className="text-white hover:bg-gray-700">Middle (600-900 words)</SelectItem>
                  <SelectItem value="long" className="text-white hover:bg-gray-700">Long (900-1000 words)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-white flex items-center">
                <Globe className="w-4 h-4 mr-1" />
                Content Language
              </Label>
               <Select
                 value={language}
                 onValueChange={(value) => {
                   console.log('Language changing from', language, 'to', value);
                   onLanguageChange(value);
                 }}
               >
                 <SelectTrigger className="bg-white/10 border-white/20 text-white max-w-xs">
                   <SelectValue placeholder="Select language" />
                 </SelectTrigger>
                 <SelectContent className="bg-gray-900 border-white/20 text-white">
                   <SelectItem value="english" className="text-white hover:bg-gray-700">English</SelectItem>
                   <SelectItem value="hebrew" className="text-white hover:bg-gray-700">Hebrew</SelectItem>
                   <SelectItem value="spanish" className="text-white hover:bg-gray-700">Spanish</SelectItem>
                   <SelectItem value="french" className="text-white hover:bg-gray-700">French</SelectItem>
                   <SelectItem value="german" className="text-white hover:bg-gray-700">German</SelectItem>
                   <SelectItem value="italian" className="text-white hover:bg-gray-700">Italian</SelectItem>
                   <SelectItem value="portuguese" className="text-white hover:bg-gray-700">Portuguese</SelectItem>
                   <SelectItem value="russian" className="text-white hover:bg-gray-700">Russian</SelectItem>
                   <SelectItem value="chinese" className="text-white hover:bg-gray-700">Chinese</SelectItem>
                   <SelectItem value="japanese" className="text-white hover:bg-gray-700">Japanese</SelectItem>
                   <SelectItem value="korean" className="text-white hover:bg-gray-700">Korean</SelectItem>
                   <SelectItem value="arabic" className="text-white hover:bg-gray-700">Arabic</SelectItem>
                 </SelectContent>
               </Select>
               {language === 'hebrew' && (
                 <div className="mt-2 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-md">
                   <p className="text-yellow-300 text-sm">
                     Currently set to Hebrew. If you want English, please select "English" from the dropdown above.
                   </p>
                 </div>
               )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Edit3 className="w-5 h-5 mr-2" />
            Custom Instructions
          </CardTitle>
          <CardDescription className="text-gray-300">
            Add custom instructions for content generation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <Label className="text-white">Free Prompt</Label>
            <Textarea
              value={customPrompt}
              onChange={(e) => onCustomPromptChange(e.target.value)}
              placeholder="Add custom instructions for your content... 

Suggestions:
• Include specific links to embed in articles
• Add brand-specific terminology or phrases
• Specify target keywords or topics to focus on
• Include calls-to-action preferences
• Add formatting requirements (bullet points, numbered lists, etc.)
• Specify sources or references to include
• Custom tone adjustments for your brand voice"
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 min-h-[120px]"
            />
            <p className="text-sm text-gray-400">
              These instructions will be applied to all generated content alongside your other strategy settings.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ContentStructure;
