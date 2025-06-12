
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Customer } from '@/types/customer';
import { StrategySettings } from '@/hooks/strategy/useContentStrategy';
import ContentGoals from './ContentGoals';
import AudienceDemographics from './AudienceDemographics';
import MessagePsychology from './MessagePsychology';
import ContentStructure from './ContentStructure';
import SEOKeywords from './SEOKeywords';

interface ContentStrategyTabsProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  settings: StrategySettings;
  customer: Customer;
  onSettingChange: (key: keyof StrategySettings, value: any) => void;
  onMessageStyleToggle: (style: string) => void;
}

const ContentStrategyTabs = ({
  activeTab,
  setActiveTab,
  settings,
  customer,
  onSettingChange,
  onMessageStyleToggle
}: ContentStrategyTabsProps) => {
  const handleContentGoalChange = (goal: string) => {
    onSettingChange('contentGoal', goal);
  };

  const handleSettingsChange = (newSettings: any) => {
    onSettingChange('audienceProfile', newSettings.audienceProfile);
  };

  const handleContentDepthChange = (depth: string) => {
    onSettingChange('contentDepth', depth);
  };

  const handleCommunicationStyleChange = (style: string) => {
    onSettingChange('communicationStyle', style);
  };

  const handleCampaignStrategyChange = (strategy: string) => {
    onSettingChange('campaignStrategy', strategy);
  };

  const handleContentLengthChange = (length: string) => {
    onSettingChange('contentLength', length);
  };

  const handleLanguageChange = (language: string) => {
    onSettingChange('language', language);
  };

  const handleCustomPromptChange = (prompt: string) => {
    onSettingChange('customPrompt', prompt);
  };

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <TabsList className="grid w-full grid-cols-5 bg-white/10">
        <TabsTrigger value="goals" className="text-white data-[state=active]:bg-purple-600">
          Content Goals
        </TabsTrigger>
        <TabsTrigger value="audience" className="text-white data-[state=active]:bg-purple-600">
          Audience Profile
        </TabsTrigger>
        <TabsTrigger value="psychology" className="text-white data-[state=active]:bg-purple-600">
          Message Psychology
        </TabsTrigger>
        <TabsTrigger value="structure" className="text-white data-[state=active]:bg-purple-600">
          Content Structure
        </TabsTrigger>
        <TabsTrigger value="seo" className="text-white data-[state=active]:bg-purple-600">
          SEO Settings
        </TabsTrigger>
      </TabsList>

      <TabsContent value="goals" className="mt-6">
        <ContentGoals 
          contentGoal={settings.contentGoal}
          onContentGoalChange={handleContentGoalChange}
        />
      </TabsContent>

      <TabsContent value="audience" className="mt-6">
        <AudienceDemographics 
          settings={settings}
          onSettingsChange={handleSettingsChange}
        />
      </TabsContent>

      <TabsContent value="psychology" className="mt-6">
        <MessagePsychology 
          messageStyle={settings.messageStyle}
          onMessageStyleToggle={onMessageStyleToggle}
        />
      </TabsContent>

      <TabsContent value="structure" className="mt-6">
        <ContentStructure 
          contentDepth={settings.contentDepth}
          communicationStyle={settings.communicationStyle}
          campaignStrategy={settings.campaignStrategy}
          contentLength={settings.contentLength}
          language={settings.language}
          customPrompt={settings.customPrompt}
          onContentDepthChange={handleContentDepthChange}
          onCommunicationStyleChange={handleCommunicationStyleChange}
          onCampaignStrategyChange={handleCampaignStrategyChange}
          onContentLengthChange={handleContentLengthChange}
          onLanguageChange={handleLanguageChange}
          onCustomPromptChange={handleCustomPromptChange}
        />
      </TabsContent>

      <TabsContent value="seo" className="mt-6">
        <SEOKeywords customer={customer} />
      </TabsContent>
    </Tabs>
  );
};

export default ContentStrategyTabs;
