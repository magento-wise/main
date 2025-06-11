
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Settings, Users, Target, MessageCircle, Calendar, Sparkles, Palette, Brain } from 'lucide-react';
import AdvancedAudienceSettings from '../components/AdvancedAudienceSettings';
import AdvancedContentGoals from '../components/AdvancedContentGoals';
import AdvancedToneVoice from '../components/AdvancedToneVoice';
import AdvancedPublishingSettings from '../components/AdvancedPublishingSettings';
import AdvancedAIOptions from '../components/AdvancedAIOptions';
import AdvancedBrandIdentity from '../components/AdvancedBrandIdentity';
import ContentStrategy from '@/components/ContentStrategy';
import { Customer } from '@/types/customer';

interface Strategy {
  contentGoals: string[];
  targetAudience: string;
  toneStyle: string[];
  contentTopics: string[];
  callToActions: string[];
  brandColors: {
    primary: string;
    secondary: string;
    accent?: string;
  };
  visualStyle: string;
}

interface Stage3AdvancedSettingsProps {
  strategy: Strategy;
  brandColors: { primary: string; secondary: string; accent?: string };
  onSaveSettings: () => void;
  onUpdateField: (field: keyof Strategy, value: any) => void;
  customer?: Customer;
}

const Stage3AdvancedSettings: React.FC<Stage3AdvancedSettingsProps> = ({
  strategy,
  brandColors,
  onSaveSettings,
  onUpdateField,
  customer
}) => {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center">
            <Settings className="w-8 h-8 text-purple-400" />
          </div>
        </div>
        <h1 className="text-4xl font-bold text-white mb-4">
          Advanced Settings (Optional)
        </h1>
        <p className="text-xl text-gray-300 max-w-3xl mx-auto">
          Fine-tune every detail of your content strategy — ideal for experienced marketers or power users.
        </p>
      </div>

      {/* Advanced Settings Tabs */}
      <Card className="bg-white/5 backdrop-blur-sm border-white/10 shadow-2xl">
        <CardContent className="p-6">
          <Tabs defaultValue="strategy" className="w-full">
            <TabsList className="grid w-full grid-cols-7 bg-white/10">
              <TabsTrigger value="strategy" className="text-white data-[state=active]:bg-purple-600">
                <Brain className="w-4 h-4 mr-2" />
                Strategy
              </TabsTrigger>
              <TabsTrigger value="audience" className="text-white data-[state=active]:bg-purple-600">
                <Users className="w-4 h-4 mr-2" />
                Audience
              </TabsTrigger>
              <TabsTrigger value="goals" className="text-white data-[state=active]:bg-purple-600">
                <Target className="w-4 h-4 mr-2" />
                Goals
              </TabsTrigger>
              <TabsTrigger value="tone" className="text-white data-[state=active]:bg-purple-600">
                <MessageCircle className="w-4 h-4 mr-2" />
                Tone
              </TabsTrigger>
              <TabsTrigger value="publishing" className="text-white data-[state=active]:bg-purple-600">
                <Calendar className="w-4 h-4 mr-2" />
                Publishing
              </TabsTrigger>
              <TabsTrigger value="ai" className="text-white data-[state=active]:bg-purple-600">
                <Sparkles className="w-4 h-4 mr-2" />
                AI Options
              </TabsTrigger>
              <TabsTrigger value="brand" className="text-white data-[state=active]:bg-purple-600">
                <Palette className="w-4 h-4 mr-2" />
                Brand
              </TabsTrigger>
            </TabsList>

            <div className="mt-6">
              <TabsContent value="strategy">
                {customer && (
                  <ContentStrategy customer={customer} onUpdate={() => {}} />
                )}
              </TabsContent>

              <TabsContent value="audience">
                <AdvancedAudienceSettings
                  strategy={strategy}
                  onUpdateField={onUpdateField}
                />
              </TabsContent>

              <TabsContent value="goals">
                <AdvancedContentGoals
                  strategy={strategy}
                  onUpdateField={onUpdateField}
                />
              </TabsContent>

              <TabsContent value="tone">
                <AdvancedToneVoice
                  strategy={strategy}
                  onUpdateField={onUpdateField}
                />
              </TabsContent>

              <TabsContent value="publishing">
                <AdvancedPublishingSettings
                  strategy={strategy}
                  onUpdateField={onUpdateField}
                />
              </TabsContent>

              <TabsContent value="ai">
                <AdvancedAIOptions
                  strategy={strategy}
                  onUpdateField={onUpdateField}
                />
              </TabsContent>

              <TabsContent value="brand">
                <AdvancedBrandIdentity
                  strategy={strategy}
                  onUpdateField={onUpdateField}
                />
              </TabsContent>
            </div>
          </Tabs>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-center">
        <Button
          onClick={onSaveSettings}
          className="h-12 px-8 text-lg font-semibold"
          style={{ 
            backgroundColor: brandColors.primary,
            borderColor: brandColors.primary 
          }}
        >
          Save Advanced Settings & Continue to Dashboard
        </Button>
      </div>
    </div>
  );
};

export default Stage3AdvancedSettings;
