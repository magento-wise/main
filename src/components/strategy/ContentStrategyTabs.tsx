
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Target, Brain, Users, FileText, Palette } from 'lucide-react';
import { Customer } from '@/types/customer';
import { StrategySettings } from '@/hooks/strategy/types';
import ContentGoals from './ContentGoals';
import MessagePsychology from './MessagePsychology';
import AudienceDemographics from './AudienceDemographics';
import ContentStructure from './ContentStructure';
import VisualDesign from './VisualDesign';

interface ContentStrategyTabsProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  settings: StrategySettings;
  customer: Customer;
  onSettingChange: (key: keyof StrategySettings, value: any) => void;
  onMessageStyleToggle: (style: string) => void;
  onVisualDesignChange: (visualDesign: any) => void;
}

const ContentStrategyTabs = ({
  activeTab,
  setActiveTab,
  settings,
  customer,
  onSettingChange,
  onMessageStyleToggle,
  onVisualDesignChange
}: ContentStrategyTabsProps) => {
  const handleLLMOChange = (enabled: boolean) => {
    onSettingChange('enableLLMO', enabled);
  };

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="grid w-full grid-cols-5 bg-white/10">
        <TabsTrigger value="goals" className="flex items-center gap-2">
          <Target className="w-4 h-4" />
          Goals
          {settings.contentGoal !== 'brandBuilding' && (
            <Badge variant="secondary" className="ml-1">!</Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="psychology" className="flex items-center gap-2">
          <Brain className="w-4 h-4" />
          Psychology
        </TabsTrigger>
        <TabsTrigger value="demographics" className="flex items-center gap-2">
          <Users className="w-4 h-4" />
          Audience
        </TabsTrigger>
        <TabsTrigger value="structure" className="flex items-center gap-2">
          <FileText className="w-4 h-4" />
          Structure
        </TabsTrigger>
        <TabsTrigger value="visual" className="flex items-center gap-2">
          <Palette className="w-4 h-4" />
          Visual
        </TabsTrigger>
      </TabsList>

      <div className="mt-6">
        <TabsContent value="goals" className="space-y-6">
          <ContentGoals
            contentGoal={settings.contentGoal}
            customPrompt={settings.customPrompt}
            enableLLMO={settings.enableLLMO}
            onContentGoalChange={(goal) => onSettingChange('contentGoal', goal)}
            onCustomPromptChange={(prompt) => onSettingChange('customPrompt', prompt)}
            onEnableLLMOChange={handleLLMOChange}
          />
        </TabsContent>

        <TabsContent value="psychology" className="space-y-6">
          <MessagePsychology
            messageStyle={settings.messageStyle}
            onMessageStyleToggle={onMessageStyleToggle}
          />
        </TabsContent>

        <TabsContent value="demographics" className="space-y-6">
          <AudienceDemographics
            audienceProfile={settings.audienceProfile}
            onAudienceProfileChange={(profile) => onSettingChange('audienceProfile', profile)}
          />
        </TabsContent>

        <TabsContent value="structure" className="space-y-6">
          <ContentStructure
            contentDepth={settings.contentDepth}
            communicationStyle={settings.communicationStyle}
            campaignStrategy={settings.campaignStrategy}
            contentLength={settings.contentLength}
            language={settings.language}
            customPrompt={settings.customPrompt}
            onContentDepthChange={(depth) => onSettingChange('contentDepth', depth)}
            onCommunicationStyleChange={(style) => onSettingChange('communicationStyle', style)}
            onCampaignStrategyChange={(strategy) => onSettingChange('campaignStrategy', strategy)}
            onContentLengthChange={(length) => onSettingChange('contentLength', length)}
            onLanguageChange={(lang) => onSettingChange('language', lang)}
            onCustomPromptChange={(prompt) => onSettingChange('customPrompt', prompt)}
          />
        </TabsContent>

        <TabsContent value="visual" className="space-y-6">
          <VisualDesign
            visualDesign={settings.visualDesign}
            onVisualDesignChange={onVisualDesignChange}
          />
        </TabsContent>
      </div>
    </Tabs>
  );
};

export default ContentStrategyTabs;
