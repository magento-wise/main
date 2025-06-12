
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Save, RotateCcw } from 'lucide-react';
import { Customer } from '@/types/customer';
import ContentGoals from './strategy/ContentGoals';
import AudienceDemographics from './strategy/AudienceDemographics';
import MessagePsychology from './strategy/MessagePsychology';
import ContentStructure from './strategy/ContentStructure';
import SEOKeywords from './strategy/SEOKeywords';
import ContentAdvancedSettings from './strategy/ContentAdvancedSettings';
import { useContentStrategy, StrategySettings } from '@/hooks/strategy/useContentStrategy';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface ContentStrategyProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategy = ({ customer, onUpdate }: ContentStrategyProps) => {
  const [activeTab, setActiveTab] = useState('goals');
  
  const {
    settings,
    isLoading,
    savedTabs,
    handleSettingChange,
    handleMessageStyleToggle,
    saveStrategy,
    resetSettings
  } = useContentStrategy(customer, onUpdate);

  const handleContentGoalChange = (goal: string) => {
    handleSettingChange('contentGoal', goal);
  };

  const handleSettingsChange = (newSettings: any) => {
    handleSettingChange('audienceProfile', newSettings.audienceProfile);
  };

  const handleContentDepthChange = (depth: string) => {
    handleSettingChange('contentDepth', depth);
  };

  const handleCommunicationStyleChange = (style: string) => {
    handleSettingChange('communicationStyle', style);
  };

  const handleCampaignStrategyChange = (strategy: string) => {
    handleSettingChange('campaignStrategy', strategy);
  };

  const handleContentLengthChange = (length: string) => {
    handleSettingChange('contentLength', length);
  };

  const handleLanguageChange = (language: string) => {
    handleSettingChange('language', language);
  };

  const handleCustomPromptChange = (prompt: string) => {
    handleSettingChange('customPrompt', prompt);
  };

  const handleAdvancedSettingsUpdate = async (challenges: string[], aspirations: string) => {
    try {
      const { error } = await supabase
        .from('customers')
        .update({
          audience_challenges: challenges,
          audience_aspirations: aspirations,
          updated_at: new Date().toISOString()
        })
        .eq('id', customer.id);

      if (error) throw error;

      toast({
        title: "Advanced Settings Updated",
        description: "Audience targeting preferences have been saved successfully."
      });

      onUpdate();
    } catch (error: any) {
      console.error('Error updating advanced settings:', error);
      toast({
        title: "Update Failed",
        description: error.message || "Failed to save advanced settings.",
        variant: "destructive"
      });
    }
  };

  const hasUnsavedChanges = !savedTabs.has('goals') || !savedTabs.has('psychology') || 
                           !savedTabs.has('demographics') || !savedTabs.has('structure') || 
                           !savedTabs.has('seo');

  return (
    <div className="space-y-6">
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
                onMessageStyleToggle={handleMessageStyleToggle}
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

          {/* Save/Reset Actions */}
          <div className="flex justify-between items-center mt-8 pt-6 border-t border-white/10">
            <Button
              variant="outline"
              onClick={resetSettings}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset to Defaults
            </Button>
            
            <Button
              onClick={saveStrategy}
              disabled={isLoading || !hasUnsavedChanges}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 mr-2 animate-spin border-2 border-white border-t-transparent rounded-full" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Strategy
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Advanced Settings */}
      <ContentAdvancedSettings 
        customer={customer}
        onUpdate={handleAdvancedSettingsUpdate}
      />
    </div>
  );
};

export default ContentStrategy;
