
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Customer } from '@/types/customer';
import { StrategySettings } from '@/hooks/strategy/types';
import ContentGoals from './ContentGoals';
import MessagePsychology from './MessagePsychology';
import AudienceDemographics from './AudienceDemographics';
import ContentStructure from './ContentStructure';
import VisualDesignSettings from './VisualDesignSettings';
import ArticleStructureTab from './ArticleStructureTab';
import { Badge } from '@/components/ui/badge';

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
  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="grid w-full grid-cols-6 bg-white/10">
        <TabsTrigger value="goals" className="text-white data-[state=active]:bg-purple-600">
          Goals
        </TabsTrigger>
        <TabsTrigger value="psychology" className="text-white data-[state=active]:bg-purple-600">
          Psychology
        </TabsTrigger>
        <TabsTrigger value="demographics" className="text-white data-[state=active]:bg-purple-600">
          Demographics
        </TabsTrigger>
        <TabsTrigger value="structure" className="text-white data-[state=active]:bg-purple-600">
          Structure
        </TabsTrigger>
        <TabsTrigger value="article-structure" className="text-white data-[state=active]:bg-purple-600 relative">
          Article Structure
          {settings.articleStructure?.structureEnabled && (
            <Badge variant="secondary" className="ml-1 bg-green-600/20 text-green-300 text-xs">
              Active
            </Badge>
          )}
        </TabsTrigger>
        <TabsTrigger value="visual" className="text-white data-[state=active]:bg-purple-600">
          Visual
        </TabsTrigger>
      </TabsList>

      <TabsContent value="goals">
        <ContentGoals
          contentGoal={settings.contentGoal}
          enableLLMO={settings.enableLLMO}
          onContentGoalChange={(goal) => onSettingChange('contentGoal', goal)}
          onLLMOToggle={(enabled) => onSettingChange('enableLLMO', enabled)}
        />
      </TabsContent>

      <TabsContent value="psychology">
        <MessagePsychology
          messageStyle={settings.messageStyle}
          onMessageStyleToggle={onMessageStyleToggle}
        />
      </TabsContent>

      <TabsContent value="demographics">
        <AudienceDemographics
          audienceProfile={settings.audienceProfile}
          onAudienceProfileChange={(profile) => onSettingChange('audienceProfile', profile)}
        />
      </TabsContent>

      <TabsContent value="structure">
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

      <TabsContent value="article-structure">
        <ArticleStructureTab
          articleStructure={settings.articleStructure}
          onArticleStructureChange={(structure) => onSettingChange('articleStructure', structure)}
        />
      </TabsContent>

      <TabsContent value="visual">
        <VisualDesignSettings
          visualDesign={settings.visualDesign}
          onVisualDesignChange={onVisualDesignChange}
        />
      </TabsContent>
    </Tabs>
  );
};

export default ContentStrategyTabs;
