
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
  customPrompt?: string;
  onContentDepthChange: (depth: string) => void;
  onCommunicationStyleChange: (style: string) => void;
  onCampaignStrategyChange: (strategy: string) => void;
  onContentLengthChange: (length: string) => void;
  onLanguageChange: (language: string) => void;
  onCustomPromptChange: (prompt: string) => void;
}

const ContentStructure: React.FC<ContentStructureProps> = ({
  contentDepth,
  communicationStyle,
  campaignStrategy,
  contentLength,
  language,
  customPrompt = '',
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
            <Globe className="w-5 h-5 mr-2" />
            Content Language
          </CardTitle>
          <CardDescription className="text-gray-300">
            Choose the language for your content generation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label className="text-white">Content Language</Label>
            <Select
              value={language}
              onValueChange={onLanguageChange}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="english">English</SelectItem>
                <SelectItem value="hebrew">עברית (Hebrew)</SelectItem>
                <SelectItem value="spanish">Español (Spanish)</SelectItem>
                <SelectItem value="french">Français (French)</SelectItem>
                <SelectItem value="german">Deutsch (German)</SelectItem>
                <SelectItem value="italian">Italiano (Italian)</SelectItem>
                <SelectItem value="portuguese">Português (Portuguese)</SelectItem>
                <SelectItem value="russian">Русский (Russian)</SelectItem>
                <SelectItem value="arabic">العربية (Arabic)</SelectItem>
                <SelectItem value="chinese">中文 (Chinese)</SelectItem>
                <SelectItem value="japanese">日本語 (Japanese)</SelectItem>
                <SelectItem value="korean">한국어 (Korean)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-gray-400">
              All generated articles will be written in the selected language
            </p>
          </div>
        </CardContent>
      </Card>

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
                <SelectContent className="bg-gray-900 border-white/20">
                  <SelectItem value="formal">Formal Professional</SelectItem>
                  <SelectItem value="semiformal">Semi-Formal</SelectItem>
                  <SelectItem value="conversational">Conversational</SelectItem>
                  <SelectItem value="friendly">Friendly & Direct</SelectItem>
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
                <SelectContent className="bg-gray-900 border-white/20">
                  <SelectItem value="standalone">Standalone Articles</SelectItem>
                  <SelectItem value="contentSeries">Content Series</SelectItem>
                  <SelectItem value="seasonal">Seasonal Campaigns</SelectItem>
                  <SelectItem value="productLaunch">Product Launch Support</SelectItem>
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
            Content Length
          </CardTitle>
          <CardDescription className="text-gray-300">
            Choose your preferred article length
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label className="text-white">Outline Length</Label>
            <Select
              value={contentLength}
              onValueChange={onContentLengthChange}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="short">Short (up to 600 words)</SelectItem>
                <SelectItem value="middle">Middle (600-900 words)</SelectItem>
                <SelectItem value="long">Long (900-1000 words)</SelectItem>
              </SelectContent>
            </Select>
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
