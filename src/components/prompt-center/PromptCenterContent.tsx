
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Zap, Users } from 'lucide-react';
import UserListWithPrompts from './UserListWithPrompts';
import ClaudeEnhancementPrompt from './ClaudeEnhancementPrompt';

const PromptCenterContent = () => {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-2">Prompt Management Center</h1>
        <p className="text-gray-300">Configure AI prompts and view user-specific content strategies</p>
      </div>

      <Tabs defaultValue="claude-enhancement" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-white/10 backdrop-blur-md">
          <TabsTrigger value="claude-enhancement" className="data-[state=active]:bg-white/20 text-white">
            <Zap className="w-4 h-4 mr-2" />
            Claude Enhancement
          </TabsTrigger>
          <TabsTrigger value="user-prompts" className="data-[state=active]:bg-white/20 text-white">
            <Users className="w-4 h-4 mr-2" />
            User Prompts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="claude-enhancement" className="space-y-4">
          <ClaudeEnhancementPrompt />
        </TabsContent>

        <TabsContent value="user-prompts" className="space-y-4">
          <UserListWithPrompts />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PromptCenterContent;
