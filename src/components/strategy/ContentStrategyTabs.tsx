
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Check } from 'lucide-react';
import { Customer } from '@/types/customer';
import { StrategySettings } from '@/hooks/strategy/useContentStrategy';
import ContentGoals from './ContentGoals';
import MessagePsychology from './MessagePsychology';
import AudienceDemographics from './AudienceDemographics';
import ContentStructure from './ContentStructure';
import VisualDesign from './VisualDesign';
import ArticleStructureBuilder from './wizard/components/ArticleStructureBuilder';

interface ContentStrategyTabsProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  settings: StrategySettings;
  customer: Customer;
  onSettingChange: (key: keyof StrategySettings, value: any) => void;
  onMessageStyleToggle: (style: string) => void;
  onVisualDesignChange?: (visualDesign: any) => void;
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
  const savedTabs = customer.strategy_settings ? new Set(['goals', 'psychology', 'demographics', 'structure', 'visual', 'builder']) : new Set();

  const TabBadge = ({ tabName }: { tabName: string }) => {
    if (savedTabs.has(tabName)) {
      return (
        <Badge variant="secondary" className="ml-2 bg-green-600 text-white">
          <Check className="w-3 h-3 mr-1" />
          Saved
        </Badge>
      );
    }
    return null;
  };

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="grid grid-cols-6 w-full bg-black/20 border border-white/10">
        <TabsTrigger value="goals" className="text-white data-[state=active]:bg-purple-600 data-[state=active]:text-white">
          Goals
          <TabBadge tabName="goals" />
        </TabsTrigger>
        <TabsTrigger value="psychology" className="text-white data-[state=active]:bg-purple-600 data-[state=active]:text-white">
          Psychology
          <TabBadge tabName="psychology" />
        </TabsTrigger>
        <TabsTrigger value="demographics" className="text-white data-[state=active]:bg-purple-600 data-[state=active]:text-white">
          Demographics
          <TabBadge tabName="demographics" />
        </TabsTrigger>
        <TabsTrigger value="structure" className="text-white data-[state=active]:bg-purple-600 data-[state=active]:text-white">
          Structure
          <TabBadge tabName="structure" />
        </TabsTrigger>
        <TabsTrigger value="builder" className="text-white data-[state=active]:bg-purple-600 data-[state=active]:text-white">
          Article Builder
          <TabBadge tabName="builder" />
        </TabsTrigger>
        <TabsTrigger value="visual" className="text-white data-[state=active]:bg-purple-600 data-[state=active]:text-white">
          Visual
          <TabBadge tabName="visual" />
        </TabsTrigger>
      </TabsList>

      <div className="mt-6">
        <TabsContent value="goals" className="bg-transparent">
          <ContentGoals
            contentGoal={settings.contentGoal}
            customPrompt={settings.customPrompt}
            enableLLMO={settings.enableLLMO}
            onContentGoalChange={(value) => onSettingChange('contentGoal', value)}
            onCustomPromptChange={(value) => onSettingChange('customPrompt', value)}
            onEnableLLMOChange={(value) => onSettingChange('enableLLMO', value)}
          />
        </TabsContent>

        <TabsContent value="psychology" className="bg-transparent">
          <MessagePsychology
            messageStyle={settings.messageStyle}
            onMessageStyleToggle={onMessageStyleToggle}
          />
        </TabsContent>

        <TabsContent value="demographics" className="bg-transparent">
          <AudienceDemographics
            audienceProfile={settings.audienceProfile!}
            onAudienceProfileChange={(value) => onSettingChange('audienceProfile', value)}
          />
        </TabsContent>

        <TabsContent value="structure" className="bg-transparent">
          <ContentStructure
            contentDepth={settings.contentDepth}
            communicationStyle={settings.communicationStyle}
            campaignStrategy={settings.campaignStrategy}
            contentLength={settings.contentLength}
            language={settings.language}
            customPrompt={settings.customPrompt}
            onContentDepthChange={(value) => onSettingChange('contentDepth', value)}
            onCommunicationStyleChange={(value) => onSettingChange('communicationStyle', value)}
            onCampaignStrategyChange={(value) => onSettingChange('campaignStrategy', value)}
            onContentLengthChange={(value) => onSettingChange('contentLength', value)}
            onLanguageChange={(value) => onSettingChange('language', value)}
            onCustomPromptChange={(value) => onSettingChange('customPrompt', value)}
          />
        </TabsContent>

        <TabsContent value="builder" className="bg-transparent">
          <ArticleStructureBuilder />
        </TabsContent>

        <TabsContent value="visual" className="bg-transparent">
          <VisualDesign
            settings={settings.visualDesign}
            onSettingsChange={(newSettings) => {
              console.log('VisualDesign onSettingsChange called with:', newSettings);
              if (onVisualDesignChange) {
                onVisualDesignChange(newSettings);
              } else {
                onSettingChange('visualDesign', newSettings);
              }
            }}
          />
        </TabsContent>
      </div>
    </Tabs>
  );
};

export default ContentStrategyTabs;
