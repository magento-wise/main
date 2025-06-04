
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Customer } from '@/types/customer';
import ContentGoals from './strategy/ContentGoals';
import AudienceDemographics from './strategy/AudienceDemographics';
import MessagePsychology from './strategy/MessagePsychology';
import ContentStructure from './strategy/ContentStructure';
import SEOKeywords from './strategy/SEOKeywords';
import AutomationStatusBanner from './strategy/AutomationStatusBanner';

interface ContentStrategyProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategy = ({ customer, onUpdate }: ContentStrategyProps) => {
  const [activeTab, setActiveTab] = useState('goals');
  const [isSyncing, setIsSyncing] = useState(false);

  // Initialize strategy settings with defaults
  const strategySettings = customer.strategy_settings || {
    contentGoal: 'brandBuilding',
    messageStyle: [],
    audienceProfile: {
      ageGroup: 'millennials',
      genderFocus: 'neutral',
      incomeLevel: 'middle',
      education: 'university',
      professionalLevel: 'mid-management',
      companySize: 'small',
      techSavviness: 'comfortable',
      lifestyle: 'balanced'
    },
    contentDepth: 'overview',
    communicationStyle: 'conversational',
    campaignStrategy: 'standalone',
    contentLength: 'middle',
    customPrompt: ''
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      // Add sync logic here if needed
      onUpdate();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleContentGoalChange = (goal: string) => {
    // Update logic would go here
    console.log('Content goal changed:', goal);
  };

  const handleMessageStyleToggle = (style: string) => {
    // Update logic would go here
    console.log('Message style toggled:', style);
  };

  const handleSettingsChange = (newSettings: any) => {
    // Update logic would go here
    console.log('Settings changed:', newSettings);
  };

  const handleContentDepthChange = (depth: string) => {
    console.log('Content depth changed:', depth);
  };

  const handleCommunicationStyleChange = (style: string) => {
    console.log('Communication style changed:', style);
  };

  const handleCampaignStrategyChange = (strategy: string) => {
    console.log('Campaign strategy changed:', strategy);
  };

  const handleContentLengthChange = (length: string) => {
    console.log('Content length changed:', length);
  };

  const handleCustomPromptChange = (prompt: string) => {
    console.log('Custom prompt changed:', prompt);
  };

  return (
    <div className="space-y-6">
      <AutomationStatusBanner 
        customer={customer} 
        isSyncing={isSyncing}
        onSync={handleSync}
      />
      
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Content Strategy & Voice</CardTitle>
          <CardDescription className="text-gray-300">
            Configure how AI generates content that matches your brand and audience
          </CardDescription>
        </CardHeader>
        <CardContent>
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
                contentGoal={strategySettings.contentGoal}
                onContentGoalChange={handleContentGoalChange}
              />
            </TabsContent>

            <TabsContent value="audience" className="mt-6">
              <AudienceDemographics 
                settings={strategySettings}
                onSettingsChange={handleSettingsChange}
              />
            </TabsContent>

            <TabsContent value="psychology" className="mt-6">
              <MessagePsychology 
                messageStyle={strategySettings.messageStyle}
                onMessageStyleToggle={handleMessageStyleToggle}
              />
            </TabsContent>

            <TabsContent value="structure" className="mt-6">
              <ContentStructure 
                contentDepth={strategySettings.contentDepth}
                communicationStyle={strategySettings.communicationStyle}
                campaignStrategy={strategySettings.campaignStrategy}
                contentLength={strategySettings.contentLength}
                customPrompt={strategySettings.customPrompt}
                onContentDepthChange={handleContentDepthChange}
                onCommunicationStyleChange={handleCommunicationStyleChange}
                onCampaignStrategyChange={handleCampaignStrategyChange}
                onContentLengthChange={handleContentLengthChange}
                onCustomPromptChange={handleCustomPromptChange}
              />
            </TabsContent>

            <TabsContent value="seo" className="mt-6">
              <SEOKeywords customer={customer} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default ContentStrategy;
