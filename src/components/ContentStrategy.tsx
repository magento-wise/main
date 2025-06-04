
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Check, Eye, Palette } from 'lucide-react';
import { Customer } from '@/types/customer';

import StrategyPreviewModal from './strategy/StrategyPreviewModal';
import AudienceDemographics from './strategy/AudienceDemographics';
import VisualDesign from './strategy/VisualDesign';
import AutomationStatusBanner from './strategy/AutomationStatusBanner';
import QuickSetupTemplates from './strategy/QuickSetupTemplates';
import ContentGoals from './strategy/ContentGoals';
import MessagePsychology from './strategy/MessagePsychology';
import ContentStructure from './strategy/ContentStructure';
import { useContentStrategy } from '@/hooks/useContentStrategy';

interface ContentStrategyProps {
  customer: Customer;
  onUpdate: () => void;
}

const ContentStrategy: React.FC<ContentStrategyProps> = ({ customer, onUpdate }) => {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  
  const {
    settings,
    setSettings,
    isLoading,
    isSyncing,
    savedTabs,
    handleQuickSetup,
    handleSettingChange,
    handleMessageStyleToggle,
    handleVisualDesignChange,
    syncWithActivepieces,
    saveStrategy,
    resetSettings
  } = useContentStrategy(customer, onUpdate);

  return (
    <div className="space-y-6">
      <AutomationStatusBanner
        customer={customer}
        isSyncing={isSyncing}
        onSync={syncWithActivepieces}
      />

      <QuickSetupTemplates onQuickSetup={handleQuickSetup} />

      <Tabs defaultValue="goals" className="space-y-6">
        <TabsList className="bg-white/10 border-white/20">
          <TabsTrigger value="goals" className="text-white flex items-center gap-2">
            Content Goals
            {savedTabs.has('goals') && <Check className="w-3 h-3 text-green-400" />}
          </TabsTrigger>
          <TabsTrigger value="psychology" className="text-white flex items-center gap-2">
            Message Psychology
            {savedTabs.has('psychology') && <Check className="w-3 h-3 text-green-400" />}
          </TabsTrigger>
          <TabsTrigger value="demographics" className="text-white flex items-center gap-2">
            <Users className="w-4 h-4" />
            Audience Demographics
            {savedTabs.has('demographics') && <Check className="w-3 h-3 text-green-400" />}
          </TabsTrigger>
          <TabsTrigger value="structure" className="text-white flex items-center gap-2">
            Content Structure
            {savedTabs.has('structure') && <Check className="w-3 h-3 text-green-400" />}
          </TabsTrigger>
          <TabsTrigger value="visual" className="text-white flex items-center gap-2">
            <Palette className="w-4 h-4" />
            Visual Design
            {savedTabs.has('visual') && <Check className="w-3 h-3 text-green-400" />}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="goals">
          <ContentGoals
            contentGoal={settings.contentGoal}
            onContentGoalChange={(value) => handleSettingChange('contentGoal', value)}
          />
        </TabsContent>

        <TabsContent value="psychology">
          <MessagePsychology
            messageStyle={settings.messageStyle}
            onMessageStyleToggle={handleMessageStyleToggle}
          />
        </TabsContent>

        <TabsContent value="demographics">
          <AudienceDemographics
            settings={settings}
            onSettingsChange={setSettings}
          />
        </TabsContent>

        <TabsContent value="structure">
          <ContentStructure
            contentDepth={settings.contentDepth}
            communicationStyle={settings.communicationStyle}
            campaignStrategy={settings.campaignStrategy}
            onContentDepthChange={(value) => handleSettingChange('contentDepth', value)}
            onCommunicationStyleChange={(value) => handleSettingChange('communicationStyle', value)}
            onCampaignStrategyChange={(value) => handleSettingChange('campaignStrategy', value)}
          />
        </TabsContent>

        <TabsContent value="visual">
          <VisualDesign
            settings={settings.visualDesign || {
              brand_color_1: '#0066CC',
              brand_color_2: '#FF6600',
              brand_color_3: '',
              brand_color_4: '',
              brand_color_usage: '',
              design_style: 'Professional',
              visual_mood: 'Professional',
              color_intensity: 6,
              use_gradients: false,
              visual_elements: [],
              background_style: 'Abstract',
              business_industry: 'Technology',
              custom_industry: '',
              avoid_elements: '',
              avoid_colors: '',
              adapt_to_post_mood: false,
              include_trends: false,
              image_format: 'Square (1024x1024)',
              image_quality: 'HD',
              visual_complexity: 6,
              use_photography: false,
              use_layers: false,
              enforce_colors: true,
              enforce_consistency: true,
              creative_freedom: 5,
              use_metaphors: false,
              include_content_icons: true
            }}
            onSettingsChange={handleVisualDesignChange}
          />
        </TabsContent>
      </Tabs>

      {/* Action Buttons */}
      <div className="flex justify-between">
        <div className="space-x-3">
          <Button
            onClick={() => setIsPreviewOpen(true)}
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            <Eye className="w-4 h-4 mr-2" />
            Preview Impact
          </Button>
        </div>
        <div className="space-x-3">
          <Button
            onClick={resetSettings}
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            Reset All
          </Button>
          <Button
            onClick={saveStrategy}
            disabled={isLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isLoading ? 'Saving...' : customer.activepieces_workflow_id ? 'Save & Sync Strategy' : 'Save Strategy'}
          </Button>
        </div>
      </div>

      <StrategyPreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        settings={settings}
        onApplyStrategy={saveStrategy}
      />
    </div>
  );
};

export default ContentStrategy;
