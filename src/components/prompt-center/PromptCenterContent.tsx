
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
      <div className="text-center bg-slate-800/50 backdrop-blur-sm rounded-lg p-6 border border-slate-700/50">
        <h1 className="text-3xl font-bold text-white mb-2">Prompt Management Center</h1>
        <p className="text-gray-300">Configure AI prompts and view user-specific content strategies</p>
      </div>

      <Tabs defaultValue="claude-enhancement" className="w-full">
        <TabsList className="grid w-full grid-cols-3 grid-rows-2 gap-y-3 gap-x-2 bg-slate-800/70 backdrop-blur-md p-2 h-auto border border-slate-700/50">
          <TabsTrigger value="claude-enhancement" className="data-[state=active]:bg-white/20 text-white text-xs h-12 flex flex-col items-center justify-center">
            <Zap className="w-4 h-4 mb-1" />
            <span>Claude Enhancement</span>
          </TabsTrigger>
          <TabsTrigger value="user-prompts" className="data-[state=active]:bg-white/20 text-white text-xs h-12 flex flex-col items-center justify-center">
            <Users className="w-4 h-4 mb-1" />
            <span>User Prompts</span>
          </TabsTrigger>
          <TabsTrigger value="wordpress-publishing" className="data-[state=active]:bg-white/20 text-white text-xs h-12 flex flex-col items-center justify-center">
            <Globe className="w-4 h-4 mb-1" />
            <span>WordPress Publishing</span>
          </TabsTrigger>
          <TabsTrigger value="claude-stage5" className="data-[state=active]:bg-white/20 text-white text-xs h-12 flex flex-col items-center justify-center">
            <Sparkles className="w-4 h-4 mb-1" />
            <span>Claude Stage 5</span>
          </TabsTrigger>
          <TabsTrigger value="youtube-channel-suggestion" className="data-[state=active]:bg-white/20 text-white text-xs h-12 flex flex-col items-center justify-center">
            <Youtube className="w-4 h-4 mb-1" />
            <span>YouTube Channel Suggestion</span>
          </TabsTrigger>
          <TabsTrigger value="full-prompt-editor" className="data-[state=active]:bg-white/20 text-white text-xs h-12 flex flex-col items-center justify-center">
            <Edit className="w-4 h-4 mb-1" />
            <span>Full Prompt Editor</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="claude-enhancement" className="space-y-4 bg-slate-800/30 backdrop-blur-sm rounded-lg p-6 border border-slate-700/30">
          <ArticleReviewsPrompt />
          <ClaudeEnhancementPrompt />
        </TabsContent>

        <TabsContent value="user-prompts" className="space-y-4 bg-slate-800/30 backdrop-blur-sm rounded-lg p-6 border border-slate-700/30">
          <UserListWithPrompts />
        </TabsContent>

        <TabsContent value="wordpress-publishing" className="space-y-4 bg-slate-800/30 backdrop-blur-sm rounded-lg p-6 border border-slate-700/30">
          <ArticleStructurePrompt />
          <WordPressPublishingConfig />
        </TabsContent>

        <TabsContent value="claude-stage5" className="space-y-4 bg-slate-800/30 backdrop-blur-sm rounded-lg p-6 border border-slate-700/30">
          <ClaudeStage5Prompt />
        </TabsContent>

        <TabsContent value="youtube-channel-suggestion" className="space-y-4 bg-slate-800/30 backdrop-blur-sm rounded-lg p-6 border border-slate-700/30">
          <YouTubeChannelSuggestionPrompt />
        </TabsContent>

        <TabsContent value="full-prompt-editor" className="space-y-4 bg-slate-800/30 backdrop-blur-sm rounded-lg p-6 border border-slate-700/30">
          <FullPromptEditor />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PromptCenterContent;
