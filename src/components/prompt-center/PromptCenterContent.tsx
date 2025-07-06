
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Zap, Users, Globe, Edit, Sparkles, Youtube } from 'lucide-react';
import UserListWithPrompts from './UserListWithPrompts';
import ClaudeEnhancementPrompt from './ClaudeEnhancementPrompt';
import ArticleReviewsPrompt from './ArticleReviewsPrompt';
import ClaudeStage5Prompt from './ClaudeStage5Prompt';
import WordPressPublishingConfig from './WordPressPublishingConfig';
import ArticleStructurePrompt from './ArticleStructurePrompt';
import FullPromptEditor from './FullPromptEditor';
import YouTubeChannelSuggestionPrompt from './YouTubeChannelSuggestionPrompt';

const PromptCenterContent = () => {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-2">Prompt Management Center</h1>
        <p className="text-gray-300">Configure AI prompts and view user-specific content strategies</p>
      </div>

      <Tabs defaultValue="claude-enhancement" className="w-full">
        <TabsList className="grid w-full grid-cols-6 bg-white/10 backdrop-blur-md">
          <TabsTrigger value="claude-enhancement" className="data-[state=active]:bg-white/20 text-white">
            <Zap className="w-4 h-4 mr-2" />
            Claude Enhancement
          </TabsTrigger>
          <TabsTrigger value="user-prompts" className="data-[state=active]:bg-white/20 text-white">
            <Users className="w-4 h-4 mr-2" />
            User Prompts
          </TabsTrigger>
          <TabsTrigger value="wordpress-publishing" className="data-[state=active]:bg-white/20 text-white">
            <Globe className="w-4 h-4 mr-2" />
            WordPress Publishing
          </TabsTrigger>
          <TabsTrigger value="claude-stage5" className="data-[state=active]:bg-white/20 text-white">
            <Sparkles className="w-4 h-4 mr-2" />
            Claude Stage 5
          </TabsTrigger>
          <TabsTrigger value="youtube-channel-suggestion" className="data-[state=active]:bg-white/20 text-white">
            <Youtube className="w-4 h-4 mr-2" />
            YouTube Channel Suggestion
          </TabsTrigger>
          <TabsTrigger value="full-prompt-editor" className="data-[state=active]:bg-white/20 text-white">
            <Edit className="w-4 h-4 mr-2" />
            Full Prompt Editor
          </TabsTrigger>
        </TabsList>

        <TabsContent value="claude-enhancement" className="space-y-4">
          <ArticleReviewsPrompt />
          <ClaudeEnhancementPrompt />
        </TabsContent>

        <TabsContent value="user-prompts" className="space-y-4">
          <UserListWithPrompts />
        </TabsContent>

        <TabsContent value="wordpress-publishing" className="space-y-4">
          <ArticleStructurePrompt />
          <WordPressPublishingConfig />
        </TabsContent>

        <TabsContent value="claude-stage5" className="space-y-4">
          <ClaudeStage5Prompt />
        </TabsContent>

        <TabsContent value="youtube-channel-suggestion" className="space-y-4">
          <YouTubeChannelSuggestionPrompt />
        </TabsContent>

        <TabsContent value="full-prompt-editor" className="space-y-4">
          <FullPromptEditor />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PromptCenterContent;
