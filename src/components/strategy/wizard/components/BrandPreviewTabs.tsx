
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import BrandBannerPreview from './BrandBannerPreview';
import DalleBannerPreview from './DalleBannerPreview';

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

interface BrandSettings {
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  style: 'modern' | 'professional' | 'minimal' | 'creative' | 'tech' | 'corporate';
  industry: string;
  mood: 'energetic' | 'calm' | 'sophisticated' | 'playful' | 'authoritative';
  visualElements: string[];
  brandPersonality: string[];
}

interface BrandPreviewTabsProps {
  strategy: Strategy;
  brandSettings: BrandSettings;
}

const BrandPreviewTabs: React.FC<BrandPreviewTabsProps> = ({
  strategy,
  brandSettings
}) => {
  return (
    <Tabs defaultValue="template" className="w-full">
      <TabsList className="grid w-full grid-cols-2 bg-white/10">
        <TabsTrigger value="template" className="text-white data-[state=active]:bg-purple-600">
          Template Banners
        </TabsTrigger>
        <TabsTrigger value="dalle" className="text-white data-[state=active]:bg-purple-600">
          AI Generated (DALL-E)
        </TabsTrigger>
      </TabsList>

      <TabsContent value="template" className="mt-6">
        <BrandBannerPreview strategy={strategy} />
      </TabsContent>

      <TabsContent value="dalle" className="mt-6">
        <DalleBannerPreview brandSettings={brandSettings} />
      </TabsContent>
    </Tabs>
  );
};

export default BrandPreviewTabs;
